const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('output-canvas');
const canvasCtx = canvasElement.getContext('2d');
const gestureOutput = document.getElementById('gesture-output');
const btnSpeak = document.getElementById('btn-speak');

let currentDetectedText = "";

// Função para calcular a distância entre 2 pontos 3D
function getDistance(p1, p2) {
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) +
    Math.pow(p1.y - p2.y, 2) +
    Math.pow((p1.z || 0) - (p2.z || 0), 2)
  );
}

// Fala a tradução via sintetizador nativo
function speakText(text) {
  if ('speechSynthesis' in window && text.length > 0) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    window.speechSynthesis.speak(utterance);
  }
}

// Algoritmo de vetor de distância (Imune a rotações da mão)
function classifyGesture(landmarks) {
  const wrist = landmarks[0];

  // Um dedo está ESTENDIDO se a ponta dele estiver mais longe do pulso do que a sua junta intermediária.
  const isIndexExtended  = getDistance(landmarks[8], wrist)  > getDistance(landmarks[6], wrist);
  const isMiddleExtended = getDistance(landmarks[12], wrist) > getDistance(landmarks[10], wrist);
  const isRingExtended   = getDistance(landmarks[16], wrist) > getDistance(landmarks[14], wrist);
  const isPinkyExtended  = getDistance(landmarks[20], wrist) > getDistance(landmarks[18], wrist);

  // O polegar é avaliado medindo sua distância até a base do dedo mínimo (ponto 17)
  const isThumbExtended  = getDistance(landmarks[4], landmarks[17]) > getDistance(landmarks[2], landmarks[17]);

  // Regras de Combinação de Gestos em Libras
  
  // 1. Mão Aberta (Número 5)
  if (isIndexExtended && isMiddleExtended && isRingExtended && isPinkyExtended && isThumbExtended) {
    return "Mão Aberta / Número 5";
  }

  // 2. Letra B (Todos os 4 dedos estendidos para cima, polegar recolhido)
  if (isIndexExtended && isMiddleExtended && isRingExtended && isPinkyExtended && !isThumbExtended) {
    return "Letra B";
  }

  // 3. Letra L (Indicador e Polegar abertos)
  if (isIndexExtended && isThumbExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return "Letra L";
  }

  // 4. Letra V / Sinal de Paz (Indicador e Médio abertos)
  if (isIndexExtended && isMiddleExtended && !isRingExtended && !isPinkyExtended && !isThumbExtended) {
    return "Letra V / Paz";
  }

  // 5. Letra I (Apenas dedo mínimo estendido)
  if (isPinkyExtended && !isIndexExtended && !isMiddleExtended && !isRingExtended) {
    return "Letra I";
  }

  // 6. Indicador (Número 1)
  if (isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended && !isThumbExtended) {
    return "Número 1 / Indicador";
  }

  // 7. Letra A ou Letra S (Dedos fechados)
  if (!isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    if (isThumbExtended) {
      return "Letra A";
    }
    return "Letra S / Punho Fechado";
  }

  return "Ajuste a posição da mão...";
}

function onResults(results) {
  canvasElement.width = videoElement.videoWidth;
  canvasElement.height = videoElement.videoHeight;

  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    for (const landmarks of results.multiHandLandmarks) {
      // Desenha as articulações na tela
      drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#00E676', lineWidth: 4 });
      drawLandmarks(canvasCtx, landmarks, { color: '#FF3D00', lineWidth: 2, radius: 4 });

      // Detecta a posição
      const detected = classifyGesture(landmarks);
      if (detected !== currentDetectedText) {
        currentDetectedText = detected;
        gestureOutput.textContent = currentDetectedText;
      }
    }
  } else {
    gestureOutput.textContent = "Nenhuma mão detectada";
    currentDetectedText = "";
  }
  canvasCtx.restore();
}

// Inicialização do MediaPipe Hands via CDN
const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.6
});

hands.onResults(onResults);

// Inicializa a câmera do navegador
const camera = new Camera(videoElement, {
  onFrame: async () => {
    await hands.send({ image: videoElement });
  },
  width: 640,
  height: 480
});

camera.start();

// Botão de Áudio
btnSpeak.addEventListener('click', () => {
  if (currentDetectedText && currentDetectedText !== "Nenhuma mão detectada") {
    speakText(currentDetectedText);
  }
});