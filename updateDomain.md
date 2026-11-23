# Deploying Angular + FastAPI on MicroK8s — Public Access via a Subdomain

This document records the final step needed to make the application reachable from the internet: **routing a public hostname to the MicroK8s cluster** after discovering that `engage.braeburn.com` was pointing to a different server.

---

## 1. Context / The Problem

During deployment, the application was healthy **inside** the cluster:

```bash
kubectl -n bsl-results-analysis run tmp --rm -it --restart=Never \
  --image=curlimages/curl -- \
  curl -si http://api/health
# HTTP/1.1 200 OK
# server: uvicorn
# {"status":"ok"}
```

but **from the internet** the same endpoint returned a 404 with unexpected headers:

```bash
curl -i https://engage.braeburn.com/api/health
# HTTP/1.1 404 Not Found
# Server: nginx/1.22.1
# X-Powered-By: ASP.NET
```

These headers do not come from your FastAPI app (`uvicorn`) or your UI pod (`nginx-unprivileged`). They come from **another machine** entirely.

### Root Cause

| | Value |
|---|---|
| `engage.braeburn.com` resolves to | `197.234.131.118` |
| Server running MicroK8s | `197.136.222.130` |

**DNS points the domain at a different server.** That server runs Nginx 1.22.1 + ASP.NET + Guacamole and handles every request for `engage.braeburn.com`. Your MicroK8s cluster never receives external traffic, so all the Ingress / TLS / middleware configuration was correct but never exercised.

### Consequences

- External `/api/health` returned 404 from the wrong server.
- cert-manager's ACME HTTP-01 challenge could never succeed because Let's Encrypt was also reaching `197.234.131.118`, not your cluster.

---

## 2. Chosen Solution — Option B: New Subdomain

`engage.braeburn.com` is in active use (Guacamole). Rather than risk breaking that service, give the new application its **own subdomain**:

```
analysis.braeburn.com  →  197.136.222.130
```

(Replace `analysis` with whatever subdomain is acceptable in your DNS zone.)

This is **zero-risk** for the existing Guacamole app and requires no changes on the other server.

---

## 3. Steps

### 3.1 Add the DNS A record

At the DNS provider that hosts `braeburn.com`, create:

```
analysis.braeburn.com.   3600   IN   A   197.136.222.130
```

Verify propagation:

```bash
dig analysis.braeburn.com @8.8.8.8 +short
# 197.136.222.130
```

Do not proceed until this resolves correctly from a **public** resolver.

### 3.2 Update the Ingress manifest (`ui-deploy.yaml`)

Replace the `engage.braeburn.com` host and TLS secret with the new subdomain:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  namespace: bsl-results-analysis
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt
    traefik.ingress.kubernetes.io/router.middlewares: bsl-results-analysis-strip-api-prefix@kubernetescrd
spec:
  ingressClassName: traefik
  tls:
    - hosts: [analysis.braeburn.com]
      secretName: analysis-tls
  rules:
    - host: analysis.braeburn.com
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service: { name: api, port: { number: 80 } }
          - path: /
            pathType: Prefix
            backend:
              service: { name: ui, port: { number: 80 } }
```

> **Note:** `strip-api-prefix` must exist (it strips `/api` before forwarding to FastAPI, which serves `/health` and `/health/db`). If it is missing:
>
> ```bash
> cat <<'EOF' | kubectl apply -f -
> apiVersion: traefik.io/v1alpha1
> kind: Middleware
> metadata:
>   name: strip-api-prefix
>   namespace: bsl-results-analysis
> spec:
>   stripPrefix:
>     prefixes: ["/api"]
> EOF
> ```

### 3.3 Delete the old certificate and secret

cert-manager will not automatically re-issue for a different host while the old `Certificate`/`Secret` exist.

```bash
kubectl -n bsl-results-analysis delete certificate analysis-tls --ignore-not-found
kubectl -n bsl-results-analysis delete secret      analysis-tls --ignore-not-found
```

### 3.4 Apply the updated Ingress

```bash
kubectl apply -f ui-deploy.yaml
kubectl -n bsl-results-analysis get certificate -w
# Wait until READY=True (usually 30–90s)
```

If it stays `READY=False` for more than a couple of minutes:

```bash
kubectl -n bsl-results-analysis describe certificate analysis-tls
kubectl -n bsl-results-analysis describe challenge
# Look at events — the most common failure is "Waiting for HTTP-01 challenge propagation",
# which means Let's Encrypt still cannot reach your cluster.
```

### 3.5 Verify the server is reachable on ports 80 and 443

On the server:

```bash
sudo ss -tlnp | grep -E ':80|:443'
```

You should see **traefik** (or k8s / microk8s processes) listening. If you see `nginx`, stop it — it will intercept incoming traffic before Traefik:

```bash
sudo systemctl stop nginx
sudo systemctl disable nginx
```

Then confirm Traefik is exposed on the node's public IP:

```bash
kubectl -n kube-system get svc traefik
# EXTERNAL-IP should be 197.136.222.130 (or the node's IP)
```

### 3.6 Test from outside the cluster

Run from your laptop (not the server), so you exercise the full public path:

```bash
curl -i https://analysis.braeburn.com/
# HTTP/1.1 200 OK            ← Angular UI

curl -i https://analysis.braeburn.com/api/health
# HTTP/1.1 200 OK
# {"status":"ok"}            ← FastAPI via Ingress + stripPrefix

curl -i https://analysis.braeburn.com/api/health/db
# HTTP/1.1 200 OK
# {"status":"ok","database":"connected"}
```

If both return 200 with the correct JSON, the deployment is **live end-to-end**.

---

## 4. Verification Checklist

| Check | Command | Expected |
|---|---|---|
| DNS resolves to your server | `dig analysis.braeburn.com @8.8.8.8 +short` | `197.136.222.130` |
| Ports 80/443 held by Traefik | `sudo ss -tlnp \| grep -E ':80\|:443'` | `traefik` |
| Traefik has a public address | `kubectl -n kube-system get svc traefik` | `EXTERNAL-IP=197.136.222.130` |
| Certificate is ready | `kubectl -n bsl-results-analysis get certificate` | `READY=True` |
| UI responds | `curl -I https://analysis.braeburn.com/` | `200` |
| API health responds | `curl https://analysis.braeburn.com/api/health` | `{"status":"ok"}` |
| API DB health responds | `curl https://analysis.braeburn.com/api/health/db` | `{"status":"ok","database":"connected"}` |
| API pods healthy | `kubectl -n bsl-results-analysis get pods -l app=api` | `2/2 Running`, `RESTARTS=0` |

---

## 5. Troubleshooting Reference

| Symptom | Likely cause | Fix |
|---|---|---|
| `curl https://analysis…` returns `Server: nginx/1.22.1` / `X-Powered-By: ASP.NET` | DNS still pointing at the old server, or a local Nginx is intercepting | Re-check `dig`; stop local Nginx (3.5) |
| `404` from FastAPI with `server: uvicorn` | Missing `strip-api-prefix` middleware | Create it (3.2 note) and add annotation |
| Certificate stuck `READY=False` | Let's Encrypt cannot reach port 80 of your server | Confirm DNS, confirm ports, check `kubectl describe challenge` |
| `503 Service Unavailable` | Ingress points to a Service with no ready endpoints | `kubectl -n bsl-results-analysis get endpoints api` |
| Browser shows CORS errors | Angular calls absolute URL instead of `/api/...` | Change Angular `environment.ts` to use `/api`; rebuild + repush UI image |

---

## 6. Post-Deployment Hardening (recommended)

These are not required to be "live" but are worth scheduling:

1. **Pin the node's IP.** The kubelet serving certificate issue that was encountered earlier was caused by the node's IP changing between reboots. Assign `197.136.222.130` (public) and a stable private IP via static configuration or DHCP reservation.
2. **Back up PostgreSQL.** Add a `barmanObjectStore` block to the CNPG cluster in `postgres.yaml` (S3/MinIO destination).
3. **Use immutable image tags.** Replace `:latest` in the manifests with `:sha-<gitsha>` (via Kustomize `images.newTag` or `sed` in the deploy step) so rollbacks are deterministic.
4. **Automate the release sequence in CI.** Current manual flow:
   ```bash
   kubectl -n bsl-results-analysis delete job migrate-latest --ignore-not-found
   TAG=latest envsubst < migrate-job.yaml | kubectl apply -f -
   kubectl -n bsl-results-analysis wait --for=condition=complete job/migrate-latest --timeout=600s
   kubectl -n bsl-results-analysis rollout restart deploy/api deploy/ui
   kubectl -n bsl-results-analysis rollout status  deploy/api deploy/ui
   ```
   Wrap this in a GitHub Actions job that runs after the image push.

---

## 7. Rollback

To revert to the previous Ingress host (`engage.braeburn.com`) — only useful if Guacamole has moved:

```bash
git -C ~/results-analysis checkout -- deployment-manifests/ui-deploy.yaml
kubectl apply -f ~/results-analysis/deployment-manifests/ui-deploy.yaml
kubectl -n bsl-results-analysis delete certificate analysis-tls --ignore-not-found
```

The previous `web-tls` secret, if still present, will be reused automatically.

---

**Summary:** Your cluster and manifests were correct. External traffic never reached them because `engage.braeburn.com` resolves to a different machine. The fix is DNS + one Ingress host change. After completing the steps above, the application is fully deployed and publicly reachable at `https://analysis.braeburn.com/`.