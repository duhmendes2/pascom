// christ-mask.js
// Gera máscaras de pixels para diferentes formas de Cristo Ressuscitado.
// Cada forma retorna uma função: dada uma canvas de largura/altura, retorna
// um array de {x, y} com pontos-alvo onde palavras devem pousar.

(function(){

  // Desenha a silhueta e extrai pontos da área "clara" (onde as palavras ficam)
  function pointsFromDraw(width, height, drawFn, sampleStep){
    const cv = document.createElement('canvas');
    cv.width = width; cv.height = height;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0,0,width,height);
    ctx.fillStyle = '#fff';
    drawFn(ctx, width, height);
    const data = ctx.getImageData(0,0,width,height).data;
    const points = [];
    const step = sampleStep || 8;
    for(let y = 0; y < height; y += step){
      for(let x = 0; x < width; x += step){
        const i = (y * width + x) * 4;
        if(data[i] > 180){ // branco = dentro da forma
          points.push({x, y});
        }
      }
    }
    return points;
  }

  // Forma 1: Cristo Ressuscitado — silhueta com braços erguidos e aura radial
  function drawRessuscitado(ctx, W, H){
    const cx = W/2, cy = H * 0.58;
    const bodyH = H * 0.68;   // altura do corpo
    const bodyW = H * 0.14;   // largura do tronco

    ctx.save();
    ctx.translate(cx, cy);

    // Cabeça + halo (halo como parte da área clara)
    const headR = bodyH * 0.11;
    const headY = -bodyH * 0.42;
    // halo (círculo grande atrás)
    ctx.beginPath();
    ctx.arc(0, headY, headR * 2.1, 0, Math.PI * 2);
    ctx.fill();
    // cabeça sólida
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();

    // Pescoço
    ctx.fillRect(-bodyW*0.18, headY + headR*0.6, bodyW*0.36, bodyH*0.05);

    // Tronco (forma de túnica que alarga embaixo)
    ctx.beginPath();
    ctx.moveTo(-bodyW*0.6, headY + headR + bodyH*0.02);
    ctx.lineTo(bodyW*0.6, headY + headR + bodyH*0.02);
    ctx.lineTo(bodyW*1.05, bodyH*0.48);
    ctx.lineTo(-bodyW*1.05, bodyH*0.48);
    ctx.closePath();
    ctx.fill();

    // Braços erguidos (em V — gesto de ressurreição)
    // braço direito (do observador esquerdo)
    const armLen = bodyH * 0.55;
    const armW = bodyW * 0.28;
    const shoulderY = headY + headR + bodyH*0.03;
    const shoulderX = bodyW * 0.55;

    // esquerdo do observador (braço direito da figura)
    ctx.save();
    ctx.translate(-shoulderX, shoulderY);
    ctx.rotate(-Math.PI * 0.35);
    ctx.fillRect(-armW/2, -armLen, armW, armLen + armW*0.5);
    // mão
    ctx.beginPath();
    ctx.arc(0, -armLen, armW * 0.7, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();

    // direito do observador
    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(Math.PI * 0.35);
    ctx.fillRect(-armW/2, -armLen, armW, armLen + armW*0.5);
    ctx.beginPath();
    ctx.arc(0, -armLen, armW * 0.7, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();

    // Raios de luz ao redor (sunburst) — só alguns, para dar contorno
    const rayCount = 12;
    const rayInner = headR * 2.3;
    const rayOuter = headR * 4.2;
    ctx.save();
    ctx.translate(0, headY);
    for(let i = 0; i < rayCount; i++){
      const a = (i / rayCount) * Math.PI * 2;
      const x1 = Math.cos(a) * rayInner;
      const y1 = Math.sin(a) * rayInner;
      const x2 = Math.cos(a) * rayOuter;
      const y2 = Math.sin(a) * rayOuter;
      // raio trapezoidal
      const w = 0.08;
      const px = -Math.sin(a);
      const py = Math.cos(a);
      ctx.beginPath();
      ctx.moveTo(x1 - px*rayInner*w, y1 - py*rayInner*w);
      ctx.lineTo(x1 + px*rayInner*w, y1 + py*rayInner*w);
      ctx.lineTo(x2 + px*rayOuter*w*0.5, y2 + py*rayOuter*w*0.5);
      ctx.lineTo(x2 - px*rayOuter*w*0.5, y2 - py*rayOuter*w*0.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  // Forma 2: Cruz simples
  function drawCross(ctx, W, H){
    const cx = W/2, cy = H/2;
    const h = H * 0.78;
    const w = h * 0.15;
    const barY = cy - h * 0.25;
    const barW = h * 0.55;
    const barH = h * 0.15;

    // Vertical
    ctx.fillRect(cx - w/2, cy - h/2, w, h);
    // Horizontal
    ctx.fillRect(cx - barW/2, barY, barW, barH);

    // Halo circular atrás do cruzamento
    ctx.beginPath();
    ctx.arc(cx, barY + barH/2, h * 0.22, 0, Math.PI*2);
    ctx.fill();
  }

  // Forma 3: Rosto (oval com coroa de espinhos estilizada — círculos ao redor)
  function drawFace(ctx, W, H){
    const cx = W/2, cy = H/2;
    const rX = H * 0.22;
    const rY = H * 0.30;

    // Coroa / halo
    ctx.beginPath();
    ctx.arc(cx, cy - rY*0.1, rX * 1.65, 0, Math.PI*2);
    ctx.fill();

    // Rosto
    ctx.beginPath();
    ctx.ellipse(cx, cy, rX, rY, 0, 0, Math.PI*2);
    ctx.fill();

    // Cabelo longo caindo
    ctx.beginPath();
    ctx.ellipse(cx, cy + rY*0.3, rX*1.15, rY*0.8, 0, 0, Math.PI*2);
    ctx.fill();

    // Barba
    ctx.beginPath();
    ctx.ellipse(cx, cy + rY*0.5, rX*0.6, rY*0.35, 0, 0, Math.PI*2);
    ctx.fill();
  }

  // Forma 4: Coração (símbolo de amor / sagrado coração)
  function drawHeart(ctx, W, H){
    const cx = W/2, cy = H*0.55;
    const s = H * 0.35;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0.4);
    ctx.bezierCurveTo(-1.2, -0.5, -1.2, -1.4, 0, -0.8);
    ctx.bezierCurveTo(1.2, -1.4, 1.2, -0.5, 0, 0.4);
    // ponta
    ctx.moveTo(0, 0.4);
    ctx.lineTo(-0.6, -0.1);
    ctx.lineTo(0.6, -0.1);
    ctx.closePath();
    // forma completa heart
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.bezierCurveTo(1.3, 0.1, 1.3, -1.1, 0.4, -0.9);
    ctx.bezierCurveTo(0.1, -0.85, 0, -0.6, 0, -0.3);
    ctx.bezierCurveTo(0, -0.6, -0.1, -0.85, -0.4, -0.9);
    ctx.bezierCurveTo(-1.3, -1.1, -1.3, 0.1, 0, 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Exporta
  window.ChristMask = {
    getPoints(shape, width, height, sampleStep){
      let draw;
      switch(shape){
        case 'cross': draw = drawCross; break;
        case 'face': draw = drawFace; break;
        case 'heart': draw = drawHeart; break;
        case 'ressuscitado':
        default: draw = drawRessuscitado;
      }
      return pointsFromDraw(width, height, draw, sampleStep);
    },
    // Para desenhar uma "névoa" leve da forma no fundo
    drawShape(ctx, shape, width, height){
      ctx.fillStyle = '#fff';
      switch(shape){
        case 'cross': drawCross(ctx, width, height); break;
        case 'face': drawFace(ctx, width, height); break;
        case 'heart': drawHeart(ctx, width, height); break;
        default: drawRessuscitado(ctx, width, height);
      }
    }
  };

})();
