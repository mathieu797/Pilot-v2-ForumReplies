const TAU = Math.PI * 2;

function cockpit(ctx, p) {
  ctx.shadowBlur = 10;
  ctx.fillStyle = p.cockpit;
  ctx.beginPath();
  ctx.ellipse(0, -4, 3, 5, 0, 0, TAU);
  ctx.fill();
}

export const SHIP_SHAPES = {
  spectre(ctx, p) {
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(11, 8);
    ctx.lineTo(4, 5);
    ctx.lineTo(0, 11);
    ctx.lineTo(-4, 5);
    ctx.lineTo(-11, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    cockpit(ctx, p);
  },

  nebuleuse(ctx, p) {
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.quadraticCurveTo(8, -6, 21, 9);
    ctx.lineTo(7, 6);
    ctx.lineTo(0, 13);
    ctx.lineTo(-7, 6);
    ctx.lineTo(-21, 9);
    ctx.quadraticCurveTo(-8, -6, 0, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, 6);
    ctx.moveTo(0, -13);
    ctx.lineTo(-9, 6);
    ctx.stroke();
    ctx.restore();

    cockpit(ctx, p);
  },

  solaris(ctx, p, t) {
    ctx.save();
    ctx.rotate(t * 0.0012);
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
      ctx.stroke();
    }
    ctx.restore();

    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU - Math.PI / 2;
      const px = Math.cos(a) * 12;
      const py = Math.sin(a) * 14;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 16;
    ctx.fillStyle = p.cockpit;
    ctx.beginPath();
    ctx.arc(0, -2, 5, 0, TAU);
    ctx.fill();
  },

  vipere(ctx, p) {
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(4, -8);
    ctx.lineTo(14, 5);
    ctx.lineTo(5, 3);
    ctx.lineTo(0, 13);
    ctx.lineTo(-5, 3);
    ctx.lineTo(-14, 5);
    ctx.lineTo(-4, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-3, -12);
    ctx.lineTo(-3, -21);
    ctx.moveTo(3, -12);
    ctx.lineTo(3, -21);
    ctx.stroke();
    ctx.restore();

    cockpit(ctx, p);
  },

  cendres(ctx, p) {
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(8, -10);
    ctx.lineTo(17, 1);
    ctx.lineTo(13, 12);
    ctx.lineTo(5, 9);
    ctx.lineTo(0, 14);
    ctx.lineTo(-5, 9);
    ctx.lineTo(-13, 12);
    ctx.lineTo(-17, 1);
    ctx.lineTo(-8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.lineTo(9, 2);
    ctx.moveTo(-7, -6);
    ctx.lineTo(7, -6);
    ctx.stroke();
    ctx.restore();

    cockpit(ctx, p);
  },
};
