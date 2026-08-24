// Variable Global para sintese de voz
let isHoverReaderActive = true;
let lastSpokenText = '';
let hoverSpeechTimeout = null;

// Função principal de síntese falada
function speakText(text) {
  if (!('speechSynthesis' in window) || !text) return;
  
  const cleanText = text.trim();
  if (!cleanText || cleanText === lastSpokenText) return;

  window.speechSynthesis.cancel(); // Para falas anteriores imediatamente

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'pt-BR';
  utterance.rate = 1.1; // Velocidade fluida para navegação em tempo real

  window.speechSynthesis.speak(utterance);
  lastSpokenText = cleanText;
}

// 1. LEITOR AUTOMÁTICO AO PASSAR O MOUSE (Mouseover Reader)
document.addEventListener('mouseover', (e) => {
  if (!isHoverReaderActive) return;

  // Encontra o elemento navegável mais próximo do ponteiro
  const target = e.target.closest('h1, h2, h3, p, button, a, img, .color-name, .texture-badge, summary, li, .promo-text');

  if (!target) return;

  clearTimeout(hoverSpeechTimeout);

  // Pequeno delay (120ms) para evitar leitura excessiva durante movimento rápido do mouse
  hoverSpeechTimeout = setTimeout(() => {
    let textToRead = '';

    if (target.tagName === 'IMG') {
      textToRead = target.getAttribute('alt') || 'Imagem do produto';
    } else if (target.getAttribute('aria-label')) {
      textToRead = target.getAttribute('aria-label');
    } else {
      textToRead = target.innerText || target.textContent;
    }

    speakText(textToRead);
  }, 120);
});

// Limpa histórico do último texto quando o mouse sai de um elemento
document.addEventListener('mouseout', (e) => {
  if (e.target.closest('h1, h2, h3, p, button, a, img, .color-name, .texture-badge, summary, li')) {
    lastSpokenText = '';
  }
});

// 2. TOGGLE DO LEITOR NO MOUSE (Ligar / Desligar)
const btnToggleHover = document.getElementById('btn-toggle-hover-reader');
const hoverStatusLabel = document.getElementById('hover-reader-status');

if (btnToggleHover) {
  btnToggleHover.addEventListener('click', () => {
    isHoverReaderActive = !isHoverReaderActive;
    
    if (isHoverReaderActive) {
      btnToggleHover.classList.add('active');
      hoverStatusLabel.textContent = 'Voz no Mouse: LIGADA';
      speakText('Leitor ao passar o mouse ativado');
    } else {
      btnToggleHover.classList.remove('active');
      hoverStatusLabel.textContent = 'Voz no Mouse: DESLIGADA';
      window.speechSynthesis.cancel();
      alert('Leitor de voz ao passar o mouse foi desativado.');
    }
  });
}

// 3. OUVIR PÁGINA TODA (Leitor Contínuo)
const btnReadPage = document.getElementById('btn-read-page');
let isReadingFullPage = false;

if (btnReadPage && 'speechSynthesis' in window) {
  btnReadPage.addEventListener('click', () => {
    if (isReadingFullPage) {
      window.speechSynthesis.cancel();
      isReadingFullPage = false;
      btnReadPage.classList.remove('speaking');
      btnReadPage.querySelector('span').textContent = 'Ouvir Página Toda';
    } else {
      const mainContent = document.getElementById('main-content');
      const textToRead = "Lumière Haute Couture. " + mainContent.innerText;
      
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.lang = 'pt-BR';
      utterance.rate = 1.0;

      utterance.onend = () => {
        isReadingFullPage = false;
        btnReadPage.classList.remove('speaking');
        btnReadPage.querySelector('span').textContent = 'Ouvir Página Toda';
      };

      window.speechSynthesis.speak(utterance);
      isReadingFullPage = true;
      btnReadPage.classList.add('speaking');
      btnReadPage.querySelector('span').textContent = 'Pausar Voz';
    }
  });
}

// 4. FILTRO DE DALTONISMO
const visionFilterSelect = document.getElementById('vision-filter');
if (visionFilterSelect) {
  visionFilterSelect.addEventListener('change', (e) => {
    const selectedMode = e.target.value;
    document.body.classList.remove('protanopia', 'deuteranopia', 'tritanopia');
    if (selectedMode !== 'default') {
      document.body.classList.add(selectedMode);
    }
  });
}

// 5. BOTÕES DE COMPRA
const buyButtons = document.querySelectorAll('.btn-buy');
const cartCounter = document.getElementById('cart-counter');
let totalItems = 0;

buyButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    totalItems++;
    if (cartCounter) cartCounter.textContent = totalItems;

    const originalText = btn.textContent;
    btn.textContent = '✓ Adicionado!';
    btn.style.backgroundColor = '#16a34a';

    const cardTitle = btn.closest('.product-card')?.querySelector('.product-title')?.textContent || 'Item';
    speakText(`${cardTitle} adicionado à sacola de compras.`);

    setTimeout(() => {
      btn.textContent = originalText;
      btn.style.backgroundColor = '';
    }, 1500);
  });
});

// 6. BUSCA ACCESSÍVEL
const searchBtn = document.getElementById('btn-search');
if (searchBtn) {
  searchBtn.addEventListener('click', () => {
    const query = prompt('O que você está procurando? (ex: Vestido, Seda, Amarelo)');
    if (query) {
      speakText(`Buscando por: ${query}`);
      alert(`Buscando por: "${query}"`);
    }
  });
}