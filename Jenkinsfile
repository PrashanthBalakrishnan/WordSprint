pipeline {
    agent {
        label 'windows-deploy'
    }

    options {
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
        skipDefaultCheckout(true)
        timestamps()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install') {
            steps {
                powershell '''
                    $ErrorActionPreference = "Stop"
                    $nodeVersion = [version]((node --version).TrimStart("v"))
                    if ($nodeVersion -lt [version]"22.12.0") {
                        throw "Node.js 22.12.0 or newer is required."
                    }
                    npm ci --no-audit --no-fund
                    if ($LASTEXITCODE -ne 0) {
                        throw "npm ci failed."
                    }
                '''
            }
        }

        stage('Test') {
            steps {
                powershell '''
                    $ErrorActionPreference = "Stop"
                    npm test
                    if ($LASTEXITCODE -ne 0) {
                        throw "Tests failed."
                    }
                '''
            }
        }

        stage('Build') {
            steps {
                powershell '''
                    $ErrorActionPreference = "Stop"
                    npm run build
                    if ($LASTEXITCODE -ne 0) {
                        throw "Production build failed."
                    }
                '''
            }
        }

        stage('Deploy') {
            when {
                branch 'main'
            }
            steps {
                powershell '''
                    $ErrorActionPreference = "Stop"
                    & ".\\scripts\\Deploy-Wordsprint.ps1" -RepositoryRoot (Get-Location).Path
                    if ($LASTEXITCODE -ne 0) {
                        throw "Deployment failed."
                    }
                '''
            }
        }
    }

    post {
        always {
            deleteDir()
        }
    }
}
