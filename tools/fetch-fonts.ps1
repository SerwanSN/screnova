param([string]$OutDir = (Join-Path (Split-Path $PSScriptRoot -Parent) 'ui'))
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path (Join-Path $OutDir 'fonts') | Out-Null
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

$requests = @(
    @{ Family = 'IBM Plex Sans Arabic'; Css = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap'; Keep = @('arabic', 'latin'); Prefix = 'plex-ar' },
    @{ Family = 'IBM Plex Mono'; Css = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&display=swap'; Keep = @('latin'); Prefix = 'plex-mono' }
)

$outCss = New-Object System.Text.StringBuilder
[void]$outCss.AppendLine('/* Bundled from Google Fonts (SIL Open Font License 1.1): IBM Plex Sans Arabic, IBM Plex Mono */')

foreach ($req in $requests) {
    $css = (curl.exe -sS -A $ua $req.Css) -join "`n"
    $blocks = [regex]::Matches($css, '/\*\s*([a-z\-]+)\s*\*/\s*@font-face\s*\{(.*?)\}', [System.Text.RegularExpressions.RegexOptions]::Singleline)
    foreach ($b in $blocks) {
        $subset = $b.Groups[1].Value
        if ($req.Keep -notcontains $subset) { continue }
        $body = $b.Groups[2].Value
        $weight = [regex]::Match($body, 'font-weight:\s*(\d+)').Groups[1].Value
        $url = [regex]::Match($body, 'url\((https://[^)]+)\)').Groups[1].Value
        $range = [regex]::Match($body, 'unicode-range:\s*([^;]+);').Groups[1].Value.Trim()
        if (-not $weight -or -not $url) { continue }
        $file = "$($req.Prefix)-$weight-$subset.woff2"
        $dest = Join-Path $OutDir "fonts\$file"
        if (-not (Test-Path $dest)) { curl.exe -sS -o $dest $url }
        $size = (Get-Item $dest).Length
        Write-Host "$file  $size bytes"
        [void]$outCss.AppendLine("@font-face { font-family: '$($req.Family)'; font-style: normal; font-weight: $weight; font-display: swap; src: url('fonts/$file') format('woff2'); unicode-range: $range; }")
    }
}
[System.IO.File]::WriteAllText((Join-Path $OutDir 'fonts.css'), $outCss.ToString(), (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Wrote fonts.css"
