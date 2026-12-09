[CmdletBinding()]
param(
    [int[]]$CandidatePorts = @(3100, 3101, 3102, 3110, 3120, 3130),
    [string]$HostName = '127.0.0.1'
)

foreach ($port in $CandidatePorts) {
    if ($port -lt 1 -or $port -gt 65535) {
        throw "Invalid candidate port: $port"
    }

    $client = [Net.Sockets.TcpClient]::new()
    try {
        $client.Connect($HostName, $port)
        Write-Verbose "Port $port is already listening."
    }
    catch {
        Write-Output $port
        exit 0
    }
    finally {
        $client.Dispose()
    }
}

throw "No unused WordSprint port was found in the candidate list."
