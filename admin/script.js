// Sistema de Proteção por Senha
const CORRECT_PASSWORD = "ProgramacaoWeb32025";
let attempts = 3;
let isUnlocked = false;

// Verificar se já está autenticado (usando sessionStorage)
function checkAuthentication() {
    const authenticated = sessionStorage.getItem('tiger_tech_authenticated');
    if (authenticated === 'true') {
        unlockSystem();
    }
}

// Verificar senha
function checkPassword() {
    const passwordInput = document.getElementById('password-input');
    const errorMessage = document.getElementById('error-message');
    const attemptsCount = document.getElementById('attempts-count');
    const password = passwordInput.value.trim();

    if (password === CORRECT_PASSWORD) {
        sessionStorage.setItem('tiger_tech_authenticated', 'true');
        unlockSystem();
    } else {
        attempts--;
        attemptsCount.textContent = attempts;
        
        if (attempts <= 0) {
            errorMessage.textContent = '❌ Sistema bloqueado. Recarregue a página para tentar novamente.';
            document.getElementById('password-input').disabled = true;
            document.querySelector('.unlock-btn').disabled = true;
        } else {
            errorMessage.style.display = 'block';
            passwordInput.value = '';
            passwordInput.focus();
            
            // Adicionar efeito de shake
            passwordInput.style.animation = 'shake 0.5s';
            setTimeout(() => {
                passwordInput.style.animation = '';
            }, 500);
        }
    }
}

// Desbloquear sistema
function unlockSystem() {
    document.getElementById('lock-screen').style.display = 'none';
    document.getElementById('main-content').style.display = 'block';
    isUnlocked = true;
    
    // Carregar dados do sistema
    loadData();
}

// Bloquear sistema
function lockScreen() {
    if (confirm('Deseja bloquear o sistema?')) {
        sessionStorage.removeItem('tiger_tech_authenticated');
        document.getElementById('lock-screen').style.display = 'flex';
        document.getElementById('main-content').style.display = 'none';
        isUnlocked = false;
        
        // Resetar tentativas
        attempts = 3;
        document.getElementById('attempts-count').textContent = attempts;
        document.getElementById('error-message').style.display = 'none';
        document.getElementById('password-input').value = '';
        document.getElementById('password-input').disabled = false;
        document.querySelector('.unlock-btn').disabled = false;
        document.getElementById('password-input').focus();
    }
}

// Permitir Enter para enviar senha
document.addEventListener('DOMContentLoaded', function() {
    const passwordInput = document.getElementById('password-input');
    passwordInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            checkPassword();
        }
    });
    
    // Verificar autenticação ao carregar
    checkAuthentication();
    
    // Adicionar animação de shake ao CSS
    const shakeStyle = document.createElement('style');
    shakeStyle.textContent = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-10px); }
            75% { transform: translateX(10px); }
        }
    `;
    document.head.appendChild(shakeStyle);
});

// Modificar as funções existentes para verificar autenticação
const originalLoadData = loadData;
loadData = function() {
    if (!isUnlocked) return;
    originalLoadData();
};

const originalExportData = exportData;
exportData = function() {
    if (!isUnlocked) return;
    originalExportData();
};

// Resto do código JavaScript existente permanece igual
class AdminAPI {
    constructor() {
        this.baseURL = '/api';
    }

    async fetchData(endpoint) {
        const response = await fetch(`${this.baseURL}${endpoint}`);
        if (!response.ok) throw new Error(`Erro: ${response.status}`);
        return response.json();
    }

    async updateSiteStatus(siteId, status) {
        const response = await fetch(`${this.baseURL}/sites/${siteId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        return response.json();
    }

    async markAsViewed(siteId) {
        const response = await fetch(`${this.baseURL}/sites/${siteId}/visualizado`, {
            method: 'PATCH'
        });
        return response.json();
    }

    async deleteSite(siteId) {
        const response = await fetch(`${this.baseURL}/sites/${siteId}`, {
            method: 'DELETE'
        });
        return response.json();
    }

    async getSitesByStyle(style) {
        const response = await fetch(`${this.baseURL}/sites?limit=1000`);
        const sites = await response.json();
        if (style === 'todos') return sites;
        return sites.filter(site => site.estilo_escolhido == style);
    }
}

const adminAPI = new AdminAPI();
let currentLimit = 10;
let currentStatus = 'todos';
let currentStyle = 'todos';

// Carregar dados iniciais (apenas se desbloqueado)
async function loadData() {
    if (!isUnlocked) return;
    
    try {
        await loadStats();
        await loadSites();
        await loadLogs();
        updateLastRefreshTime();
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        showError('Erro ao carregar dados do sistema');
    }
}

async function loadStats() {
    const stats = await adminAPI.fetchData('/stats');
    
    const statsHTML = `
        <div class="stat-card">
            <h3>${stats.total_sites}</h3>
            <p>📊 Total de Sites</p>
        </div>
        <div class="stat-card">
            <h3>${stats.sites_pendentes}</h3>
            <p>⏳ Sites Pendentes</p>
        </div>
        <div class="stat-card">
            <h3>${stats.sites_concluidos}</h3>
            <p>✅ Sites Concluídos</p>
        </div>
        <div class="stat-card">
            <h3>${stats.total_inscritos}</h3>
            <p>📧 Inscritos Newsletter</p>
        </div>
        <div class="stat-card">
            <h3>${stats.sites_hoje}</h3>
            <p>📈 Sites Hoje</p>
        </div>
    `;
    
    document.getElementById('stats-container').innerHTML = statsHTML;
}

async function loadSites() {
    let sites;
    
    if (currentStyle === 'todos') {
        sites = await adminAPI.fetchData(`/sites?limit=${currentLimit}&status=${currentStatus}`);
    } else {
        sites = await adminAPI.getSitesByStyle(currentStyle);
        if (currentStatus !== 'todos') {
            sites = sites.filter(site => site.status === currentStatus);
        }
        sites = sites.slice(0, currentLimit);
    }
    
    // Atualizar contador
    document.getElementById('sites-count').textContent = `${sites.length} sites encontrados`;
    
    if (sites.length === 0) {
        document.getElementById('sites-container').innerHTML = `
            <div class="loading">
                📭 Nenhum site encontrado com os filtros atuais
            </div>
        `;
        return;
    }

    const sitesHTML = `
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Cliente</th>
                    <th>Título</th>
                    <th>Email</th>
                    <th>Estilo</th>
                    <th>Status</th>
                    <th>Data</th>
                    <th>Ações</th>
                </tr>
            </thead>
            <tbody>
                ${sites.map(site => `
                    <tr>
                        <td><strong>#${site.id}</strong></td>
                        <td>
                            👤 ${site.nome_cliente}
                            ${!site.visualizado ? '<span class="new-badge">NOVO</span>' : ''}
                        </td>
                        <td title="${site.titulo_site}">${site.titulo_site.substring(0, 20)}${site.titulo_site.length > 20 ? '...' : ''}</td>
                        <td>📧 ${site.email_cliente}</td>
                        <td>${getStyleIcon(site.estilo_escolhido)} ${site.estilo_escolhido}</td>
                        <td>
                            <span class="status-badge status-${site.status}">
                                ${getStatusText(site.status)}
                            </span>
                        </td>
                        <td>📅 ${new Date(site.data_criacao).toLocaleDateString('pt-BR')}</td>
                        <td>
                            <div class="action-buttons">
                                <button class="btn btn-small btn-info" onclick="viewSite(${site.id})" title="Ver detalhes">👁️</button>
                                <select class="filter-select" onchange="updateStatus(${site.id}, this.value)" style="font-size: 0.8rem; padding: 5px; min-width: 120px;" title="Alterar status">
                                    <option value="pendente" ${site.status === 'pendente' ? 'selected' : ''}>⏳ Pendente</option>
                                    <option value="em_desenvolvimento" ${site.status === 'em_desenvolvimento' ? 'selected' : ''}>🚀 Em Dev</option>
                                    <option value="concluido" ${site.status === 'concluido' ? 'selected' : ''}>✅ Concluído</option>
                                    <option value="entregue" ${site.status === 'entregue' ? 'selected' : ''}>📦 Entregue</option>
                                </select>
                                <button class="btn btn-danger btn-small" onclick="deleteSite(${site.id})" title="Deletar site">🗑️</button>
                            </div>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    
    document.getElementById('sites-container').innerHTML = sitesHTML;
}

async function loadLogs() {
    const logs = await adminAPI.fetchData('/logs?limit=10');
    
    const logsHTML = `
        <div style="max-height: 300px; overflow-y: auto;">
            ${logs.map(log => `
                <div class="site-details" style="margin-bottom: 0.8rem; padding: 0.8rem;">
                    <div style="font-weight: bold; color: var(--branco); display: flex; align-items: center; gap: 0.5rem;">
                        ${getLogIcon(log.acao)} ${log.acao}
                    </div>
                    <div style="font-size: 0.9rem; color: var(--cinza-claro); margin: 0.3rem 0;">
                        ${log.descricao}
                    </div>
                    <div style="font-size: 0.8rem; color: var(--laranja); display: flex; justify-content: space-between;">
                        <span>${new Date(log.data_acao).toLocaleString('pt-BR')}</span>
                        ${log.titulo_site ? `<span>📝 ${log.titulo_site}</span>` : ''}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    document.getElementById('logs-container').innerHTML = logsHTML;
}

function getStyleIcon(style) {
    const icons = {
        1: '🎯',
        2: '💎', 
        3: '⚡'
    };
    return icons[style] || '🎨';
}

function getLogIcon(acao) {
    const icons = {
        'novo_site': '🆕',
        'status_alterado': '🔄',
        'newsletter_inscricao': '📧',
        'site_deletado': '🗑️',
        'erro_salvar_site': '❌'
    };
    return icons[acao] || '📝';
}

function getStatusText(status) {
    const statusMap = {
        'pendente': '⏳ Pendente',
        'em_desenvolvimento': '🚀 Em Dev',
        'concluido': '✅ Concluído',
        'entregue': '📦 Entregue'
    };
    return statusMap[status] || status;
}

async function updateStatus(siteId, status) {
    try {
        await adminAPI.updateSiteStatus(siteId, status);
        await loadData();
        showSuccess(`✅ Status atualizado para ${getStatusText(status)}`);
    } catch (error) {
        showError('❌ Erro ao atualizar status');
    }
}

async function viewSite(siteId) {
    try {
        await adminAPI.markAsViewed(siteId);
        const sites = await adminAPI.fetchData('/sites');
        const site = sites.find(s => s.id === siteId);
        
        if (site) {
            showSiteDetails(site);
        }
    } catch (error) {
        showError('❌ Erro ao carregar detalhes do site');
    }
}

function showSiteDetails(site) {
    const details = `
        <div style="background: var(--azul-escuro); padding: 2rem; border-radius: 10px; max-width: 600px; margin: 2rem auto;">
            <h3 style="color: var(--laranja); margin-bottom: 1rem; text-align: center;">
                🐯 Detalhes do Site - ID: ${site.id}
            </h3>
            
            <div style="display: grid; gap: 1rem;">
                <div class="site-details">
                    <h4>👤 Informações do Cliente</h4>
                    <p><strong>Nome:</strong> ${site.nome_cliente}</p>
                    <p><strong>Email:</strong> ${site.email_cliente}</p>
                </div>
                
                <div class="site-details">
                    <h4>🎯 Configurações do Site</h4>
                    <p><strong>Título do Site:</strong> ${site.titulo_site}</p>
                    <p><strong>Hero Título:</strong> ${site.hero_titulo}</p>
                    <p><strong>Hero Texto:</strong> ${site.hero_texto}</p>
                    <p><strong>Estilo Escolhido:</strong> ${getStyleIcon(site.estilo_escolhido)} Estilo ${site.estilo_escolhido}</p>
                </div>
                
                <div class="site-details">
                    <h4>📊 Status e Data</h4>
                    <p><strong>Status:</strong> <span class="status-badge status-${site.status}">${getStatusText(site.status)}</span></p>
                    <p><strong>Data de Criação:</strong> ${new Date(site.data_criacao).toLocaleString('pt-BR')}</p>
                    <p><strong>Visualizado:</strong> ${site.visualizado ? '✅ Sim' : '❌ Não'}</p>
                </div>
                
                ${site.mensagem_adicional ? `
                <div class="site-details">
                    <h4>💬 Mensagem Adicional</h4>
                    <p>${site.mensagem_adicional}</p>
                </div>
                ` : ''}
                
                <div class="site-details">
                    <h4>🃏 Cards Configurados</h4>
                    ${site.card1_titulo ? `<p><strong>Card 1:</strong> ${site.card1_titulo} - ${site.card1_texto}</p>` : '<p>❌ Nenhum card 1 configurado</p>'}
                    ${site.card2_titulo ? `<p><strong>Card 2:</strong> ${site.card2_titulo} - ${site.card2_texto}</p>` : '<p>❌ Nenhum card 2 configurado</p>'}
                    ${site.card3_titulo ? `<p><strong>Card 3:</strong> ${site.card3_titulo} - ${site.card3_texto}</p>` : '<p>❌ Nenhum card 3 configurado</p>'}
                </div>
            </div>
            
            <div style="text-align: center; margin-top: 1.5rem;">
                <button class="btn" onclick="this.parentElement.parentElement.remove()">Fechar</button>
            </div>
        </div>
    `;
    
    // Criar modal
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        padding: 20px;
    `;
    modal.innerHTML = details;
    document.body.appendChild(modal);
    
    // Fechar modal ao clicar fora
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

async function deleteSite(siteId) {
    if (!confirm('⚠️ Tem certeza que deseja deletar este site?\n\nEsta ação não pode ser desfeita!')) {
        return;
    }
    
    try {
        await adminAPI.deleteSite(siteId);
        await loadData();
        showSuccess('✅ Site deletado com sucesso');
    } catch (error) {
        showError('❌ Erro ao deletar site');
    }
}

function filterSites(status) {
    currentStatus = status;
    loadSites();
}

function changeLimit(limit) {
    currentLimit = parseInt(limit);
    loadSites();
}

function filterByStyle(style) {
    currentStyle = style;
    loadSites();
}

async function exportData() {
    try {
        const [sites, stats, logs] = await Promise.all([
            adminAPI.fetchData('/sites?limit=1000'),
            adminAPI.fetchData('/stats'),
            adminAPI.fetchData('/logs?limit=1000')
        ]);
        
        const exportData = {
            metadata: {
                export_date: new Date().toISOString(),
                system: 'Tiger Tech Code',
                version: '1.0',
                total_sites: sites.length,
                total_subscribers: stats.total_inscritos
            },
            sites: sites,
            stats: stats,
            logs: logs
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tiger-tech-export-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        showSuccess('✅ Dados exportados com sucesso!');
    } catch (error) {
        showError('❌ Erro ao exportar dados');
    }
}

function showSystemInfo() {
    const info = `
        <div style="background: var(--azul-escuro); padding: 2rem; border-radius: 10px; max-width: 500px;">
            <h3 style="color: var(--laranja); text-align: center; margin-bottom: 1rem;">ℹ️ Informações do Sistema</h3>
            <div class="site-details">
                <p><strong>🐯 Tiger Tech Code Admin</strong></p>
                <p><strong>Versão:</strong> 1.0</p>
                <p><strong>Banco de Dados:</strong> SQLite</p>
                <p><strong>Backend:</strong> Node.js + Express</p>
                <p><strong>Última Atualização:</strong> ${new Date().toLocaleString('pt-BR')}</p>
            </div>
            <div style="text-align: center; margin-top: 1rem;">
                <button class="btn" onclick="this.parentElement.parentElement.remove()">Fechar</button>
            </div>
        </div>
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
    `;
    modal.innerHTML = info;
    document.body.appendChild(modal);
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

function updateLastRefreshTime() {
    const now = new Date();
    console.log(`🔄 Dados atualizados em: ${now.toLocaleString('pt-BR')}`);
}

function showSuccess(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--verde);
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 10000;
        animation: slideInRight 0.3s ease;
        font-family: inherit;
        max-width: 300px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 4000);
}

function showError(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--vermelho);
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 10000;
        animation: slideInRight 0.3s ease;
        font-family: inherit;
        max-width: 300px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 4000);
}

// Adicionar animação CSS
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

// Atualizar a cada 30 segundos (apenas se desbloqueado)
setInterval(() => {
    if (isUnlocked) {
        loadData();
    }
}, 30000);

// Carregar dados quando a página ganhar foco (apenas se desbloqueado)
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isUnlocked) {
        loadData();
    }
});

console.log('🐯 Tiger Tech Code Admin - Sistema carregado!');