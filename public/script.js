// API Client
class TigerTechAPI {
    constructor() {
        this.baseURL = window.location.origin + '/api';
    }

    async saveSite(siteData) {
        try {
            const response = await fetch(`${this.baseURL}/sites`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(siteData)
            });
            return await response.json();
        } catch (error) {
            console.error('Erro na API:', error);
            throw new Error('Erro de conexão com o servidor');
        }
    }

    async subscribeNewsletter(email) {
        try {
            const response = await fetch(`${this.baseURL}/newsletter`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email })
            });
            return await response.json();
        } catch (error) {
            console.error('Erro newsletter:', error);
            throw new Error('Erro ao inscrever na newsletter');
        }
    }
}

const api = new TigerTechAPI();

// Contadores de caracteres
document.querySelectorAll('input, textarea').forEach(element => {
    if (element.hasAttribute('maxlength')) {
        const counterId = element.id + '-counter';
        const counter = document.getElementById(counterId);
        
        if (counter) {
            element.addEventListener('input', function() {
                counter.textContent = this.value.length;
                
                // Validação visual
                if (this.value.length > this.maxLength * 0.8) {
                    this.style.borderColor = '#ff6b35';
                } else {
                    this.style.borderColor = '';
                }
            });
        }
    }
});

// Seleção de estilo
function selectStyle(styleNumber) {
    document.querySelectorAll('.style-option').forEach(option => {
        option.classList.remove('selected');
    });
    
    const selectedOption = document.querySelector(`.style-${styleNumber}`);
    selectedOption.classList.add('selected');
    
    const radioButton = selectedOption.querySelector('input[type="radio"]');
    radioButton.checked = true;
}

// Envio do formulário principal
document.getElementById('site-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const estiloSelecionado = document.querySelector('input[name="estilo"]:checked');
    
    if (!estiloSelecionado) {
        showNotification('Por favor, selecione um estilo para o seu site.', 'error');
        return;
    }

    // Coletar dados do formulário
    const formData = {
        titulo_site: document.getElementById('titulo').value.trim(),
        hero_titulo: document.getElementById('hero-titulo').value.trim(),
        hero_texto: document.getElementById('hero-texto').value.trim(),
        estilo_escolhido: parseInt(estiloSelecionado.value),
        nome_cliente: document.getElementById('nome').value.trim(),
        email_cliente: document.getElementById('email').value.trim(),
        mensagem_adicional: document.getElementById('mensagem').value.trim(),
        card1_titulo: document.getElementById('card1-titulo').value.trim(),
        card1_texto: document.getElementById('card1-texto').value.trim(),
        card2_titulo: document.getElementById('card2-titulo').value.trim(),
        card2_texto: document.getElementById('card2-texto').value.trim(),
        card3_titulo: document.getElementById('card3-titulo').value.trim(),
        card3_texto: document.getElementById('card3-texto').value.trim()
    };

    // Validações
    if (!formData.titulo_site || !formData.hero_titulo || !formData.hero_texto || 
        !formData.nome_cliente || !formData.email_cliente) {
        showNotification('Por favor, preencha todos os campos obrigatórios.', 'error');
        return;
    }

    if (!formData.email_cliente.includes('@')) {
        showNotification('Por favor, insira um email válido.', 'error');
        return;
    }

    // Botão de loading
    const submitBtn = this.querySelector('.btn-submit');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '⏳ Criando Site...';
    submitBtn.disabled = true;

    try {
        const resultado = await api.saveSite(formData);
        
        if (resultado.success) {
            showNotification(
                `✅ Site criado com sucesso! ID: ${resultado.site_id} - Em breve entraremos em contato.`, 
                'success'
            );
            
            // Limpar formulário
            this.reset();
            document.querySelectorAll('.style-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            
            // Resetar contadores
            document.querySelectorAll('.char-counter span').forEach(span => {
                span.textContent = '0';
            });
            
        } else {
            throw new Error(resultado.error || 'Erro desconhecido');
        }
        
    } catch (error) {
        console.error('Erro:', error);
        showNotification(`❌ Erro ao criar site: ${error.message}`, 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// Newsletter
document.getElementById('newsletterForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const emailInput = this.querySelector('.email-input');
    const email = emailInput.value.trim();
    const successElement = document.getElementById('newsletterSuccess');
    const button = this.querySelector('.newsletter-btn');
    
    if (!email || !email.includes('@')) {
        showNotification('Por favor, insira um email válido.', 'error');
        return;
    }

    const originalText = button.innerHTML;
    button.innerHTML = '⏳ Inscrevendo...';
    button.disabled = true;

    try {
        const resultado = await api.subscribeNewsletter(email);
        
        if (resultado.success) {
            successElement.classList.add('show');
            emailInput.value = '';
            
            setTimeout(() => {
                successElement.classList.remove('show');
            }, 5000);
        } else {
            throw new Error(resultado.error || 'Erro ao inscrever');
        }
        
    } catch (error) {
        showNotification(`❌ Erro na newsletter: ${error.message}`, 'error');
    } finally {
        button.innerHTML = originalText;
        button.disabled = false;
    }
});

// Função para mostrar notificações
function showNotification(message, type = 'info') {
    // Remover notificação existente
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()" style="
            background: none;
            border: none;
            color: white;
            font-size: 18px;
            cursor: pointer;
            padding: 0;
            margin-left: 10px;
        ">&times;</button>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: between;
        max-width: 400px;
        animation: slideInRight 0.3s ease;
        font-family: inherit;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 6000);
}

// Animação para a notificação
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
`;
document.head.appendChild(style);

console.log('🐯 Tiger Tech Code - Sistema carregado!');