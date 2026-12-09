# WordSprint

WordSprint is an Astro application. Production is deployed as a static build under the `/wordsprint` URL prefix:

```text
GitHub push
    -> Linux Jenkins controller (public HTTPS webhook)
    -> Jenkins Windows agent on the application server
    -> npm test / npm run build
    -> versioned C:\WordSprint\releases\<release>
    -> PM2 on 127.0.0.1:<APP_PORT>
    -> Nginx on port 80
    -> http://<windows-host>/wordsprint/
```

The existing service on port 8006 remains untouched. `localhost` in Jenkins or the Linux controller does not refer to the Windows server; all Windows deployment work is scheduled on the labeled agent.

## Required setup

### 1. GitHub and the production branch

This repository currently uses `starter`, but production deployments are intentionally restricted to `main`.

1. Create `main` from the repository state that you approve.
2. Make `main` the GitHub default branch and protect it as required.
3. Add this `Jenkinsfile` to `main`.
4. Configure a GitHub webhook or GitHub App for the Jenkins controller.

Pushes to `main` deploy. Other branches can build and test, but the declarative `Deploy` stage is skipped.

### 2. Jenkins controller plugins

Install:

- Pipeline
- Git SCM / Git client
- GitHub Branch Source
- Credentials Binding
- Timestamper
- PowerShell

If Jenkins already supplies an equivalent GitHub or Pipeline plugin set, do not install duplicate legacy plugins. The Jenkins controller needs a public HTTPS URL that GitHub can reach. Keep the webhook secret in Jenkins Credentials; never put tokens in the repository.

Create a Multibranch Pipeline job for `PrashanthBalakrishnan/WordSprint`, configure its GitHub credential, and register a GitHub webhook to the job/controller scan endpoint. Confirm that a delivery receives HTTP 200 in GitHub's webhook delivery history.

### 3. Windows Jenkins agent

Create a persistent inbound Windows agent with label:

```text
windows-deploy
```

Run it as a dedicated, non-administrator service account. That account needs:

- Read/write access to `C:\WordSprint`
- Permission to restart PM2 and reload Nginx
- No broader administrative access than required

Install for the same service account/`PATH`:

- Java compatible with the Jenkins controller
- Git
- Node.js 22.12 or newer
- npm
- PM2: `npm install --global pm2`
- PowerShell 5.1 or PowerShell 7
- Nginx for Windows

Verify in a terminal opened as the Jenkins service account:

```powershell
java -version
git --version
node --version
npm --version
pm2 --version
```

The Jenkins agent label in `Jenkinsfile` must match the actual connected agent label. If a package exists only in an interactive user's profile, PM2 or Node will not work in Jenkins.

### 4. Choose the internal PM2 port

PM2 binds to `127.0.0.1` only, so the Windows firewall should not expose its port. Run:

```powershell
$env:APP_PORT = .\scripts\Select-WordsprintPort.ps1
$env:APP_PORT
```

Set the selected number as a `APP_PORT` environment variable in the Jenkins job/agent and reuse it in the Nginx setup below. The server defaults to 3100 if no value is provided. Do not reuse port 8006.

Also set:

```text
DEPLOY_ROOT=C:\WordSprint
```

`PUBLIC_HEALTH_URL` is optional and defaults to `http://127.0.0.1/wordsprint/health.txt`.

### 5. Nginx

The supplied Nginx file is a location include, not a complete standalone `nginx.conf`. Inside the appropriate `server` block that listens on port 80, add:

```nginx
include includes/wordsprint.conf;
```

Make sure the server has permission to listen on port 80 and that the Windows firewall allows only the intended clients to reach it. Keep port 8006 owned by its existing service.

Install the managed location file and validate it:

```powershell
$env:APP_PORT = 3100 # use the value selected above
.\scripts\Install-WordsprintNginx.ps1 `
  -RepositoryRoot (Get-Location).Path `
  -NginxRoot C:\nginx `
  -AppPort $env:APP_PORT
```

The script:

1. renders `nginx/wordsprint.location.conf.template`;
2. writes `C:\nginx\conf\includes\wordsprint.conf`;
3. runs `nginx -t`;
4. reloads Nginx only if validation passes;
5. restores the previous managed file if validation/reload fails.

The `/wordsprint` prefix is preserved when Nginx proxies to the Node server. Astro is built with the same base path, so `/_astro`, favicon, and future route URLs resolve correctly.

### 6. PM2 persistence

Deploy once, then save PM2 state under the Jenkins service account:

```powershell
pm2 save
pm2 status
```

Configure a Windows startup task or the organization's approved PM2 Windows service wrapper to run `pm2 resurrect` as the same account when Windows boots. A task should:

- run whether the account is logged on or not;
- run at system startup;
- use the same user profile and `PATH` as the Jenkins agent;
- call the absolute path to `pm2.cmd resurrect`.

Do not use a different account: PM2 process state is per user profile. Reboot Windows and verify `pm2 status` from the service account before treating deployment as complete.

Nginx must also run as a Windows service or approved startup task and survive the same reboot test.

## Local validation

```sh
npm ci
npm test
npm run build
APP_PORT=3100 npm start
curl http://127.0.0.1:3100/wordsprint/health.txt
```

The health response must be exactly:

```text
wordsprint-ok
```

## Pipeline behavior

The Jenkins pipeline runs on `windows-deploy` and performs:

1. `Checkout`
2. `npm ci`
3. `npm test`
4. `npm run build`
5. `Deploy` on `main` only

The PowerShell deployment:

1. copies built output to `C:\WordSprint\releases\<timestamp>`;
2. switches `C:\WordSprint\current` to the new release;
3. replaces the PM2 app definition with `pm2 start` and runs `pm2 save`;
4. checks PM2 directly on the loopback port;
5. checks Nginx at `/wordsprint/health.txt`;
6. switches back to the previous release if either health check fails;
7. keeps the five newest releases.

Logs:

```text
C:\WordSprint\logs\wordsprint-error.log
C:\WordSprint\logs\wordsprint-out.log
```

## Manual deployment and rollback

Run from the repository checkout after a successful build:

```powershell
.\scripts\Deploy-Wordsprint.ps1 `
  -RepositoryRoot (Get-Location).Path `
  -DeployRoot C:\WordSprint `
  -AppPort $env:APP_PORT
```

If a failed deployment successfully rolls back, fix the build/pipeline issue rather than deleting release history. For an emergency rollback, point `C:\WordSprint\current` to a known-good release and reload PM2:

```powershell
$release = 'C:\WordSprint\releases\<known-good-timestamp>'
Remove-Item C:\WordSprint\current -Force
New-Item -ItemType Junction -Path C:\WordSprint\current -Target $release
$env:DEPLOY_ROOT = 'C:\WordSprint'
$env:APP_PORT = 3100
pm2 delete wordsprint
pm2 start "$release\ecosystem.config.cjs" --env production --update-env
pm2 save
```

## Verification checklist

- GitHub webhook delivery is HTTP 200 and starts a Jenkins branch build.
- The build executes on `windows-deploy`, not the Linux controller.
- A non-`main` push runs install/test/build but skips deploy.
- A `main` push creates a new timestamped release.
- `pm2 status` shows `wordsprint` online.
- `pm2 save` is run as the deployment account.
- `http://127.0.0.1/wordsprint/health.txt` returns `wordsprint-ok` through Nginx.
- `http://<windows-host>/wordsprint/` loads CSS, JavaScript, favicon, and images.
- Port 8006 still belongs to its original service.
- PM2 and Nginx restart after a Windows reboot.
- A deliberately failed health check restores the previous release.

## Troubleshooting

- **No webhook build:** check the public Jenkins URL, DNS/TLS, firewall/NAT, GitHub delivery response, webhook secret, and the Multibranch scan log.
- **Job runs on the controller:** the `windows-deploy` agent label is missing, offline, or differently named.
- **`node`/`pm2` not found:** the service account PATH differs from the interactive administrator's PATH.
- **Nginx 502:** verify PM2 is online, the selected internal port matches `includes\wordsprint.conf`, and PM2 is bound to `127.0.0.1`.
- **Nginx 404 or broken assets:** verify both Astro and the Node server use `/wordsprint`, the location preserves the prefix, and the URL includes the trailing slash.
- **Port already used:** choose another loopback port with `Select-WordsprintPort.ps1`; do not stop the unrelated service on 8006.
- **PM2 disappears after reboot:** confirm `pm2 save` and `pm2 resurrect` run as the Jenkins deployment account.
- **Rollback also fails:** inspect Jenkins output, PM2 logs, Nginx error logs, and `C:\WordSprint\releases` before pointing `current` at another release.
