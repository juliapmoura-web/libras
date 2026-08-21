const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('output-canvas');
const canvasCtx = canvasElement.getContext('2d');
const gestureOutput = document.getElementById('gesture-output');
const btnSpeak = document.getElementById('btn-speak');

let currentDetectedText = "";

// Função para falar a tradução
function speakText(text) {
  if ('speechSynthesis' in window && text.length > 0) {
    window.speechSynthesis.cancel(); // Para leituras anteriores
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    window.speechSynthesis.speak(utterance);
  }
}

// Algoritmo simplificado de geometria dos dedos
function classifyGesture(landmarks) {
  // Índices MediaPipe:
  // Polegar: 4, Indicador: 8, Médio: 12, Anelar: 16, Mínimo: 20
  // Articulações base (PIP/MCP): Indicador: 6, Médio: 10, Anelar: 14, Mínimo: 18

  const isIndexExtended = landmarks[8].y < landmarks[6].y;
  const isMiddleExtended = landmarks[12].y < landmarks[10].y;
  const isRingExtended = landmarks[16].y < landmarks[14].y;
  const isPinkyExtended = landmarks[20].y < landmarks[18].y;
  
  // Distância do polegar ao indicador para letra 'L' ou 'Joinha'
  const isThumbExtended = Math.abs(landmarks[4].x - landmarks[8].x) > 0.1;

  // Regras de Gestos
  if (isIndexExtended && isThumbExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return "Letra L";
  } 
  if (isIndexExtended && isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return "Letra V / Paz";
  }
  if (isIndexExtended && isMiddleExtended && isRingExtended && isPinkyExtended) {
    return "Mão Aberta / Número 5";
  }
  if (!isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return "Mão Fechada / Letra S";
  }
  if (isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return "Indicador / Número 1";
  }

  return "Sinal Desconhecido";
}

function onResults(results) {
  // Ajusta dimensões do canvas conforme o vídeo
  canvasElement.width = videoElement.videoWidth;
  canvasElement.height = videoElement.videoHeight;

  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    for (const landmarks of results.multiHandLandmarks) {
      // Desenha as conexões e os pontos das articulações
      drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#00E676', lineWidth: 4 });
      drawLandmarks(canvasCtx, landmarks, { color: '#FF3D00', lineWidth: 2, radius: 4 });

      // Classifica o gesto geométrico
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

// Configuração da biblioteca MediaPipe Hands
const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

hands.onResults(onResults);

// Inicialização da Câmera
const camera = new Camera(videoElement, {
  onFrame: async () => {
    await hands.send({ image: videoElement });
  },
  width: 640,
  height: 480
});

camera.start();

// Eventos de Acessibilidade
btnSpeak.addEventListener('click', () => {
  if (currentDetectedText && currentDetectedText !== "Nenhuma mão detectada") {
    speakText(currentDetectedText);
  }
});