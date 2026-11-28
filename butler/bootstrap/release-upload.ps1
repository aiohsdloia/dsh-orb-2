$ErrorActionPreference = 'Continue'
& gh release create v0.1.0 'C:\Users\10840\Documents\OpenLab\projects\dsh-orb-2\steward-runtime.zip' `
  --title 'Tianshu runtime v0.1.0' `
  --notes 'DSH 0.2.2 deps + SnowLuma 2.4.2 + whisper models. Host deploy: gh release download v0.1.0 --dir C:\steward --repo aiohsdloia/dsh-orb-2' `
  --repo aiohsdloia/dsh-orb-2
"exit=$LASTEXITCODE"
