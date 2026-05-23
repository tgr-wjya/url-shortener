export function generateConfirmationPage(destinationUrl: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Redirecting - tegarwk.dev</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .container {
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 600px;
      width: 100%;
      padding: 40px;
    }

    .header {
      text-align: center;
      margin-bottom: 30px;
    }

    .logo {
      font-size: 24px;
      font-weight: bold;
      color: #667eea;
      margin-bottom: 8px;
    }

    .subtitle {
      color: #666;
      font-size: 14px;
    }

    .divider {
      height: 2px;
      background: linear-gradient(90deg, #667eea, #764ba2);
      margin: 30px 0;
    }

    .message {
      font-size: 16px;
      color: #333;
      margin-bottom: 20px;
    }

    .url-display {
      background: #f5f5f5;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      padding: 16px;
      word-break: break-all;
      font-family: 'Monaco', 'Courier New', monospace;
      font-size: 14px;
      color: #333;
      margin-bottom: 20px;
    }

    .warning {
      background: #fff3cd;
      border-left: 4px solid #ffc107;
      padding: 16px;
      margin-bottom: 30px;
      border-radius: 4px;
    }

    .warning-icon {
      font-size: 20px;
      margin-right: 8px;
    }

    .warning-text {
      color: #856404;
      font-size: 14px;
      line-height: 1.6;
    }

    .countdown {
      text-align: center;
      font-size: 14px;
      color: #666;
      margin-bottom: 20px;
    }

    .countdown-number {
      font-weight: bold;
      color: #667eea;
    }

    .buttons {
      display: flex;
      gap: 12px;
      justify-content: center;
      flex-wrap: wrap;
    }

    .btn {
      padding: 12px 32px;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      text-decoration: none;
      display: inline-block;
    }

    .btn-primary {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
    }

    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    }

    .btn-secondary {
      background: transparent;
      color: #667eea;
      border: 2px solid #667eea;
    }

    .btn-secondary:hover {
      background: #667eea;
      color: white;
    }

    .footer {
      text-align: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      color: #999;
      font-size: 14px;
    }

    @media (max-width: 480px) {
      .container {
        padding: 24px;
      }

      .buttons {
        flex-direction: column;
      }

      .btn {
        width: 100%;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">🔗 tegarwk.dev</div>
      <div class="subtitle">Official Short Link</div>
    </div>

    <div class="divider"></div>

    <div class="message">
      You're being redirected to:
    </div>

    <div class="url-display" id="destination-url">${escapeHtml(destinationUrl)}</div>

    <div class="warning">
      <span class="warning-icon">⚠️</span>
      <span class="warning-text">
        Verify this URL before proceeding. This link was created via tegarwk.dev.
      </span>
    </div>

    <div class="countdown" id="countdown">
      Redirecting in <span class="countdown-number" id="seconds">3</span> seconds...
    </div>

    <div class="buttons">
      <button class="btn btn-primary" onclick="redirect()">Continue</button>
      <button class="btn btn-secondary" onclick="redirect()">Go now</button>
    </div>

    <div class="footer">
      made with ◉‿◉
    </div>
  </div>

  <script>
    const destinationUrl = ${JSON.stringify(destinationUrl)};
    let countdown = 3;

    function redirect() {
      window.location.href = destinationUrl;
    }

    const interval = setInterval(() => {
      countdown--;
      document.getElementById('seconds').textContent = countdown;

      if (countdown <= 0) {
        clearInterval(interval);
        redirect();
      }
    }, 1000);
  </script>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (char) => map[char]);
}
