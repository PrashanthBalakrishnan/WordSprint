# WordSprint CI/CD

This repository deploys WordSprint from GitHub to the existing Windows/PM2 environment. The Jenkins pipeline checks out `main`, installs dependencies, runs tests, builds the Astro site, then replaces the running WordSprint PM2 process with the new release.

## Current setup

```text
GitHub (main)
    -> Jenkins Multibranch Pipeline on Ubuntu
    -> inbound Windows agent (label: windows-deploy)
    -> npm ci -> npm test -> npm run build
    -> C:\WordSprint\releases\<timestamp>
    -> PM2 on Windows loopback :3100
    -> Windows Nginx :80 at /wordsprint/
    -> Docker publishes Windows :80 to Ubuntu :80
    -> http://localhost/wordsprint/
```

Jenkins and the Windows VM are both Dockerized on the Ubuntu host. Jenkins is published on host port `8080`; the Windows agent connects to it at `http://<ubuntu-host-LAN-IP>:8080/`. Windows RDP and its web console are published on `3389` and `8006`; Nginx is published on host port `80`. The Windows guest's private container address is internal and is not the URL Ubuntu clients should use. On Ubuntu, use `http://localhost/wordsprint/`; from another LAN device, use the Ubuntu host's LAN IP.

The existing Windows account is `AdminUser`. Node.js, npm, PM2, Git, Java 21, and Nginx are installed there. PM2 is already part of the Windows setup: Jenkins updates the `wordsprint` PM2 application; it does not install PM2 on every build. The Windows Docker Compose port mapping and VM disk are managed outside this repository.

## What is implemented

- `Jenkinsfile`: checkout, Node version check, clean dependency installation, tests, production build, and `main`-only deployment.
- `scripts/Deploy-Wordsprint.ps1`: copies build output into a timestamped release, switches `C:\WordSprint\current`, starts the new PM2 process, saves PM2 state, checks direct and Nginx health, and attempts rollback on failure.
- `ecosystem.config.cjs`: runs the static site server in production on loopback `127.0.0.1:3100` by default.
- `server/`: serves Astro's generated `dist/` output under `/wordsprint/`; the app itself does not bind to port 80.
- `nginx/wordsprint.location.conf.template`: Nginx route forwarding `/wordsprint/` to the PM2 port.
- `scripts/Install-WordsprintNginx.ps1`: installs the managed location include and validates Nginx before reload.
- `test/`: Node built-in tests for static serving and the base path.

The Astro `base` is `/wordsprint`. Keep this and the Nginx location prefix aligned or assets may load from the wrong URLs.

## What happens on a push

The Multibranch Pipeline is configured to include only the branch `main` (not `origin/main`). A build on `main` deploys; other branches do not run the Deploy stage. The pipeline uses the Windows agent label `windows-deploy`.

The pipeline itself is stored in this repository's `Jenkinsfile`. Do not recreate the stages manually in Jenkins. Jenkins should discover `main` as a branch job under the `WordSprint` Multibranch Pipeline.

To detect pushes without exposing Jenkins to the public internet, configure polling:

1. Open the top-level `WordSprint` Multibranch Pipeline and choose **Configure**.
2. Expand **Scan Multibranch Pipeline Triggers**.
3. Enable **Periodically if not otherwise run** and choose a suitable interval (for example, every 5 minutes).
4. Save the job.

Jenkins will index the remote branches on that schedule and build changed `main` revisions. For immediate webhook-triggered builds, Jenkins needs a stable public HTTPS URL reachable by GitHub; the private LAN address `10.0.0.80` is not sufficient. If the current configuration has no periodic scan trigger or public webhook, builds must be started manually with **Build Now**.

### GitHub trigger status

Jenkins is currently reached locally on the Ubuntu host at `http://localhost:8080/`. GitHub cannot send a webhook to a localhost or private LAN address. Configure periodic Multibranch Pipeline indexing (steps above) to detect pushes without exposing Jenkins publicly. For immediate push-triggered builds, expose Jenkins through a public HTTPS URL/tunnel and configure a GitHub webhook with its secret stored in Jenkins Credentials.

GitHub API credentials should also be configured in the Multibranch Pipeline source. Anonymous API scans are rate-limited and may sleep for several minutes. Do not put GitHub tokens, webhook secrets, or agent secrets in this repository.

## Windows deployment settings

Deployment defaults (set these in the Windows agent's environment or Jenkins node environment if you need to override them):

| Variable | Default | Purpose |
| --- | --- | --- |
| `DEPLOY_ROOT` | `C:\WordSprint` | Releases, current junction, and logs |
| `APP_PORT` | `3100` | PM2 loopback port; Nginx must use the same value |
| `PUBLIC_HEALTH_URL` | `http://127.0.0.1/wordsprint/health.txt` | Optional Nginx health-check URL |

PM2 binds to `127.0.0.1`; do not expose port 3100 through Docker or the Windows firewall. Port 8006 is the Windows web console and remains separate from WordSprint. Port 80 is the Nginx listener published by Docker for Ubuntu clients.

### Windows prerequisites already completed

- Windows VM boots inside the `dockurr/windows` Docker container.
- Java 21, Node.js (26.x), npm, Git, and PM2 are installed.
- Nginx 1.28 is installed at `C:\nginx`.
- Nginx includes `C:\nginx\conf\includes\wordsprint.conf` inside its port-80 server block.
- The Nginx include proxies `/wordsprint/` to `127.0.0.1:3100`.
- Windows Docker Compose publishes guest TCP port 80 to Ubuntu host TCP port 80.
- Jenkins has a Multibranch Pipeline for this repository and an inbound node labelled `windows-deploy`.
- WordSprint has successfully deployed; the last known working release is in `C:\WordSprint\releases`.

The inbound Jenkins agent has been started interactively from PowerShell during setup. If that console closes or Windows restarts, the node may go offline until the agent is started again. Likewise, Nginx was started manually after the VM reboot. Configure startup tasks/services for the Jenkins agent, Nginx, and `pm2 resurrect` before relying on unattended deployment after a reboot.

This is a test environment. Before relying on it beyond the trusted LAN, rotate any credentials that have appeared in console/chat history and restrict access to Jenkins and RDP.

## Run and verify a deployment

In Jenkins:

1. Make sure `windows-deploy` is online.
2. Scan the Multibranch Pipeline if `main` has a new commit.
3. Open `WordSprint → main` and select **Build Now**.
4. Confirm the stages complete: `Checkout`, `Install`, `Test`, `Build`, `Deploy`.

The deployment uses a fresh PM2 process definition so changes to the PM2 script path are applied. A successful Deploy stage reports health checks for both:

```text
http://127.0.0.1:3100/wordsprint/health.txt
http://127.0.0.1/wordsprint/health.txt
```

From Ubuntu, verify the host-published endpoint:

```sh
curl -i http://127.0.0.1/wordsprint/health.txt
curl -i http://127.0.0.1/wordsprint/
```

Expected: HTTP `200`, the health body `wordsprint-ok`, and the WordSprint page. Open `http://localhost/wordsprint/` in a browser on Ubuntu.

On Windows, useful checks are:

```powershell
pm2 status
curl.exe -i http://127.0.0.1:3100/wordsprint/health.txt
curl.exe -i http://127.0.0.1/wordsprint/health.txt
```

## Local development and CI commands

Requirements: Node.js 22.12 or newer.

```sh
npm ci
npm test
npm run build
```

To run the production server locally:

```sh
APP_PORT=3100 npm start
curl http://127.0.0.1:3100/wordsprint/health.txt
```

On PowerShell, set the variable with `$env:APP_PORT='3100'` before `npm start`.

## Releases, logs, and rollback

```text
C:\WordSprint\releases\<timestamp>
C:\WordSprint\current
C:\WordSprint\logs\wordsprint-error.log
C:\WordSprint\logs\wordsprint-out.log
```

The deployment keeps the five most recent releases. If health checks fail, it switches `current` back to the previous release and restarts PM2 from that release. A stage restart from the Jenkins UI may omit checkout/build files; use a new **Build Now** for a complete retry.

To inspect runtime state on Windows:

```powershell
pm2 status
pm2 logs wordsprint --lines 100 --nostream
Get-Content C:\WordSprint\logs\wordsprint-error.log -Tail 100
Get-Content C:\nginx\logs\error.log -Tail 100
```

## Troubleshooting

- **Branch scan does not find `Jenkinsfile`:** verify Jenkins is scanning `main` and the commit containing `Jenkinsfile` is pushed.
- **GitHub scan sleeps:** configure GitHub API credentials in Jenkins rather than anonymous API access.
- **Build cannot find PowerShell script:** run a full **Build Now**, not a stage-only restart after Jenkins has cleaned its workspace.
- **PM2 says online but the port is closed:** check `pm2 logs wordsprint`, verify the deployed release contains `server/start-server.mjs`, then run the direct health URL.
- **Direct health passes but Nginx returns 404:** confirm `C:\nginx\conf\nginx.conf` includes `includes/wordsprint.conf` inside the port-80 `server` block, then run `nginx -t` and reload.
- **Nginx returns 502:** confirm PM2 listens on `127.0.0.1:3100` and the generated include proxies to the same port.
- **Ubuntu host cannot reach the Windows guest IP:** use the Docker-published host address/port (`http://localhost/wordsprint/` on Ubuntu), not the guest-only `172.30.0.2`.
- **App works until a Windows/container reboot:** configure automatic startup for Nginx, the Jenkins agent, and PM2's saved process list (`pm2 resurrect`).
