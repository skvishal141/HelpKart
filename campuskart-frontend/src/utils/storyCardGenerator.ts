export interface StoryCardData {
  userName: string;
  badgeEmoji: string;
  headline: string;
  subline: string;
  deliveries: number;
  earnings: number;
  completedRequests: number;
  levelTitle: string;
  accentFrom?: string;
  accentTo?: string;
}

export async function generateStoryCardBlob(data: StoryCardData): Promise<Blob> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser.");

  // 1. Background gradient (HelpKart Purple theme)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, data.accentFrom || "#4822e0");
  bg.addColorStop(0.55, data.accentTo || "#5a32fa");
  bg.addColorStop(1, "#1e1b4b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft decorative glow circles
  const drawGlow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  drawGlow(180, 260, 360, "rgba(251, 191, 36, 0.25)");
  drawGlow(920, 1520, 420, "rgba(167, 139, 250, 0.28)");

  // 2. Top Brand Pill
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, 320, 110, 440, 84, 42);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("🛒 HelpKart", width / 2, 167);

  // Tagline pill
  ctx.fillStyle = "#fbbf24";
  roundRect(ctx, 370, 215, 340, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 24px system-ui, -apple-system, sans-serif";
  ctx.fillText("TRAVEL AND EARN", width / 2, 249);

  // 3. Main Glass Card
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  roundRect(ctx, 84, 340, width - 168, 1180, 64);
  ctx.fill();

  // Badge circle
  ctx.fillStyle = "#eef2ff";
  ctx.beginPath();
  ctx.arc(width / 2, 520, 115, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "120px system-ui, -apple-system, sans-serif";
  ctx.fillText(data.badgeEmoji, width / 2, 560);

  // Journey Header
  ctx.fillStyle = "#5a32fa";
  ctx.font = "800 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("MY HELPKART JOURNEY", width / 2, 700);

  // User Name
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 62px system-ui, -apple-system, sans-serif";
  ctx.fillText(data.userName, width / 2, 780);

  // Achievement Headline
  ctx.fillStyle = "#1e293b";
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  wrapText(ctx, data.headline, width / 2, 875, 800, 56);

  // Motivational Subline
  ctx.fillStyle = "#475569";
  ctx.font = "600 32px system-ui, -apple-system, sans-serif";
  wrapText(ctx, data.subline, width / 2, 995, 780, 44);

  // 4. Stats Row inside Card
  const statY = 1130;
  const statW = 385;
  const statH = 210;

  // Left stat box (Deliveries)
  ctx.fillStyle = "#f5f3ff";
  roundRect(ctx, 136, statY, statW, statH, 36);
  ctx.fill();
  ctx.fillStyle = "#5a32fa";
  ctx.font = "900 68px system-ui, -apple-system, sans-serif";
  ctx.fillText(`📦 ${data.deliveries}`, 136 + statW / 2, statY + 105);
  ctx.fillStyle = "#475569";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("Deliveries Completed", 136 + statW / 2, statY + 162);

  // Right stat box (Earnings)
  ctx.fillStyle = "#ecfdf5";
  roundRect(ctx, width - 136 - statW, statY, statW, statH, 36);
  ctx.fill();
  ctx.fillStyle = "#059669";
  ctx.font = "900 68px system-ui, -apple-system, sans-serif";
  ctx.fillText(`💰 ₹${data.earnings}`, width - 136 - statW / 2, statY + 105);
  ctx.fillStyle = "#475569";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("Total Earned", width - 136 - statW / 2, statY + 162);

  // Level Pill
  ctx.fillStyle = "#0f172a";
  roundRect(ctx, 280, 1385, 520, 76, 38);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 30px system-ui, -apple-system, sans-serif";
  ctx.fillText(`✨ Level: ${data.levelTitle}`, width / 2, 1434);

  // 5. Footer CTA
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 40px system-ui, -apple-system, sans-serif";
  ctx.fillText("Join me on HelpKart! 🚀", width / 2, 1650);

  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.font = "600 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("I'm travelling and earning with HelpKart.", width / 2, 1710);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "800 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("#HelpKart   #TravelAndEarn", width / 2, 1785);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not generate story image."));
    }, "image/png");
  });
}

export async function shareOrDownloadStory(blob: Blob, fileName: string, shareText: string) {
  const file = new File([blob], fileName, { type: "image/png" });

  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: "My HelpKart Journey",
      text: shareText,
      files: [file],
    });
    return "shared";
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ");
  let line = "";
  let currentY = y;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currentY);
}
