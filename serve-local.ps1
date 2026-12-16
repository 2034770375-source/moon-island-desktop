param(
    [int]$StartPort = 8080,
    [int]$MaxPort = 8090,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'dist'))
$indexPath = [System.IO.Path]::Combine($root, 'index.html')
$rootPrefix = $root.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar

if (-not [System.IO.File]::Exists($indexPath)) {
    throw "The built website was not found: $indexPath"
}

function Find-LocalListener {
    param(
        [int]$FirstPort,
        [int]$LastPort
    )

    for ($candidatePort = $FirstPort; $candidatePort -le $LastPort; $candidatePort++) {
        $candidate = [System.Net.Sockets.TcpListener]::new(
            [System.Net.IPAddress]::Loopback,
            $candidatePort
        )

        try {
            $candidate.Start()
            return [pscustomobject]@{
                Listener = $candidate
                Port = $candidatePort
            }
        }
        catch {
            $candidate.Stop()
        }
    }

    throw "No free local port was found between $FirstPort and $LastPort."
}

function Get-ContentType {
    param([string]$Extension)

    switch ($Extension.ToLowerInvariant()) {
        '.html' { return 'text/html; charset=utf-8' }
        '.js' { return 'text/javascript; charset=utf-8' }
        '.css' { return 'text/css; charset=utf-8' }
        '.json' { return 'application/json; charset=utf-8' }
        '.svg' { return 'image/svg+xml' }
        '.png' { return 'image/png' }
        '.jpg' { return 'image/jpeg' }
        '.jpeg' { return 'image/jpeg' }
        '.webp' { return 'image/webp' }
        '.woff2' { return 'font/woff2' }
        default { return 'application/octet-stream' }
    }
}

function Send-HttpResponse {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$Reason,
        [string]$ContentType,
        [byte[]]$Body,
        [bool]$SendBody = $true
    )

    $header = @(
        "HTTP/1.1 $StatusCode $Reason"
        "Content-Type: $ContentType"
        "Content-Length: $($Body.Length)"
        "Cache-Control: no-cache"
        "Connection: close"
        "X-Content-Type-Options: nosniff"
        ""
        ""
    ) -join "`r`n"

    $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
    $Stream.Write($headerBytes, 0, $headerBytes.Length)
    if ($SendBody -and $Body.Length -gt 0) {
        $Stream.Write($Body, 0, $Body.Length)
    }
    $Stream.Flush()
}

function Send-ErrorResponse {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$Reason,
        [string]$Message,
        [bool]$SendBody = $true
    )

    $body = [System.Text.Encoding]::UTF8.GetBytes($Message)
    Send-HttpResponse `
        -Stream $Stream `
        -StatusCode $StatusCode `
        -Reason $Reason `
        -ContentType 'text/plain; charset=utf-8' `
        -Body $body `
        -SendBody $SendBody
}

$bound = Find-LocalListener -FirstPort $StartPort -LastPort $MaxPort
$listener = $bound.Listener
$url = "http://127.0.0.1:$($bound.Port)/"

Write-Host ''
Write-Host '  Moon Island'
Write-Host '  -----------'
Write-Host "  Running at: $url"
Write-Host '  Keep this window open while using the game.'
Write-Host '  Close this window or press Ctrl+C to stop.'
Write-Host ''

if (-not $NoBrowser) {
    try {
        Start-Process -FilePath $url
    }
    catch {
        Write-Warning "The local server is ready, but the browser could not be opened automatically."
        Write-Host "Open this address manually: $url"
    }
}

try {
    while ($true) {
        if (-not $listener.Pending()) {
            Start-Sleep -Milliseconds 35
            continue
        }

        $client = $listener.AcceptTcpClient()
        $client.NoDelay = $true
        $stream = $client.GetStream()
        $reader = [System.IO.StreamReader]::new(
            $stream,
            [System.Text.Encoding]::ASCII,
            $false,
            1024,
            $true
        )

        try {
            $requestLine = $reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($requestLine)) {
                continue
            }

            $requestParts = $requestLine -split ' '
            $method = $requestParts[0].ToUpperInvariant()
            $target = $requestParts[1]
            $sendBody = $method -ne 'HEAD'

            do {
                $headerLine = $reader.ReadLine()
            } while (-not [string]::IsNullOrEmpty($headerLine))

            if ($method -ne 'GET' -and $method -ne 'HEAD') {
                Send-ErrorResponse -Stream $stream -StatusCode 405 -Reason 'Method Not Allowed' -Message 'Method not allowed.' -SendBody $sendBody
                continue
            }

            try {
                $pathOnly = ($target -split '\?', 2)[0]
                $decodedPath = [System.Uri]::UnescapeDataString($pathOnly)
                $relativePath = if ($decodedPath -eq '/') {
                    'index.html'
                }
                else {
                    $decodedPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
                }
                $filePath = [System.IO.Path]::GetFullPath([System.IO.Path]::Combine($root, $relativePath))
            }
            catch {
                Send-ErrorResponse -Stream $stream -StatusCode 400 -Reason 'Bad Request' -Message 'Invalid request path.' -SendBody $sendBody
                continue
            }

            $isInsideRoot = $filePath.StartsWith(
                $rootPrefix,
                [System.StringComparison]::OrdinalIgnoreCase
            )
            if (-not $isInsideRoot) {
                Send-ErrorResponse -Stream $stream -StatusCode 403 -Reason 'Forbidden' -Message 'Forbidden.' -SendBody $sendBody
                continue
            }

            if (-not [System.IO.File]::Exists($filePath)) {
                Send-ErrorResponse -Stream $stream -StatusCode 404 -Reason 'Not Found' -Message 'Not found.' -SendBody $sendBody
                continue
            }

            $fileInfo = [System.IO.FileInfo]::new($filePath)
            $contentType = Get-ContentType -Extension $fileInfo.Extension
            $header = @(
                'HTTP/1.1 200 OK'
                "Content-Type: $contentType"
                "Content-Length: $($fileInfo.Length)"
                'Cache-Control: no-cache'
                'Connection: close'
                'X-Content-Type-Options: nosniff'
                ''
                ''
            ) -join "`r`n"
            $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
            $stream.Write($headerBytes, 0, $headerBytes.Length)

            if ($sendBody) {
                $fileStream = [System.IO.File]::OpenRead($filePath)
                try {
                    $fileStream.CopyTo($stream)
                }
                finally {
                    $fileStream.Dispose()
                }
            }
            $stream.Flush()
        }
        catch {
            try {
                Send-ErrorResponse -Stream $stream -StatusCode 500 -Reason 'Internal Server Error' -Message 'Internal server error.'
            }
            catch {
                # The connection may already be closed by the browser.
            }
        }
        finally {
            $reader.Dispose()
            $stream.Dispose()
            $client.Dispose()
        }
    }
}
finally {
    $listener.Stop()
    Write-Host "Moon Island server stopped."
}
