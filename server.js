import express from 'express';
import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(join(__dirname, 'public')));
app.use('/admin', express.static(join(__dirname, 'admin')));

// CORS para permitir requisições
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-access-token');
    
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// Banco de dados SQLite
const db = new sqlite3.Database('./tiger_tech.db', (err) => {
    if (err) {
        console.error('❌ Erro ao conectar com SQLite:', err);
    } else {
        console.log('✅ Conectado ao SQLite!');
        initDatabase();
    }
});

function initDatabase() {
    // Tabela de sites personalizados
    db.run(`
        CREATE TABLE IF NOT EXISTS sites_personalizados (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            titulo_site VARCHAR(60) NOT NULL,
            hero_titulo VARCHAR(80) NOT NULL,
            hero_texto VARCHAR(250) NOT NULL,
            estilo_escolhido INTEGER NOT NULL,
            nome_cliente VARCHAR(100) NOT NULL,
            email_cliente VARCHAR(150) NOT NULL,
            mensagem_adicional TEXT,
            card1_titulo VARCHAR(30),
            card1_texto VARCHAR(120),
            card2_titulo VARCHAR(30),
            card2_texto VARCHAR(120),
            card3_titulo VARCHAR(30),
            card3_texto VARCHAR(120),
            data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
            status VARCHAR(20) DEFAULT 'pendente',
            visualizado BOOLEAN DEFAULT FALSE
        )
    `, (err) => {
        if (err) console.error('Erro criar tabela sites:', err);
        else console.log('✅ Tabela sites_personalizados criada/verificada');
    });

    // Tabela de newsletter
    db.run(`
        CREATE TABLE IF NOT EXISTS newsletter_inscritos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email VARCHAR(150) UNIQUE NOT NULL,
            data_inscricao DATETIME DEFAULT CURRENT_TIMESTAMP,
            ativo BOOLEAN DEFAULT TRUE
        )
    `, (err) => {
        if (err) console.error('Erro criar tabela newsletter:', err);
        else console.log('✅ Tabela newsletter_inscritos criada/verificada');
    });

    // Tabela de logs
    db.run(`
        CREATE TABLE IF NOT EXISTS logs_ativades (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            site_id INTEGER,
            acao VARCHAR(100) NOT NULL,
            descricao TEXT,
            data_acao DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (site_id) REFERENCES sites_personalizados(id) ON DELETE SET NULL
        )
    `, (err) => {
        if (err) console.error('Erro criar tabela logs:', err);
        else console.log('✅ Tabela logs_ativades criada/verificada');
    });
}

// Helper para logs
function addLog(acao, descricao, siteId = null) {
    db.run(
        `INSERT INTO logs_ativades (site_id, acao, descricao) VALUES (?, ?, ?)`,
        [siteId, acao, descricao],
        (err) => {
            if (err) console.error('Erro ao adicionar log:', err);
        }
    );
}

// ========== ROTAS DA API ==========

// 🏠 Rota principal
app.get('/', (req, res) => {
    res.sendFile(join(__dirname, 'public', 'index.html'));
});

// 📊 Painel admin
app.get('/admin', (req, res) => {
    res.sendFile(join(__dirname, 'admin', 'index.html'));
});

// 💾 Salvar site personalizado
app.post('/api/sites', (req, res) => {
    const {
        titulo_site,
        hero_titulo,
        hero_texto,
        estilo_escolhido,
        nome_cliente,
        email_cliente,
        mensagem_adicional,
        card1_titulo,
        card1_texto,
        card2_titulo,
        card2_texto,
        card3_titulo,
        card3_texto
    } = req.body;

    // Validações básicas
    if (!titulo_site || !hero_titulo || !hero_texto || !nome_cliente || !email_cliente) {
        return res.status(400).json({
            success: false,
            error: 'Todos os campos obrigatórios devem ser preenchidos'
        });
    }

    const sql = `
        INSERT INTO sites_personalizados 
        (titulo_site, hero_titulo, hero_texto, estilo_escolhido, nome_cliente, 
         email_cliente, mensagem_adicional, card1_titulo, card1_texto, 
         card2_titulo, card2_texto, card3_titulo, card3_texto) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
        titulo_site, hero_titulo, hero_texto, estilo_escolhido, nome_cliente,
        email_cliente, mensagem_adicional || '', card1_titulo || '', card1_texto || '',
        card2_titulo || '', card2_texto || '', card3_titulo || '', card3_texto || ''
    ];

    db.run(sql, params, function(err) {
        if (err) {
            console.error('❌ Erro ao salvar site:', err);
            addLog('erro_salvar_site', `Erro: ${err.message}`);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao salvar site no banco de dados' 
            });
        }
        
        const siteId = this.lastID;
        addLog('novo_site', `Site criado: ${titulo_site} - Cliente: ${nome_cliente}`, siteId);
        
        console.log(`✅ Site criado - ID: ${siteId} - Cliente: ${nome_cliente}`);
        
        res.json({
            success: true,
            message: 'Site criado com sucesso!',
            site_id: siteId,
            data: {
                titulo: titulo_site,
                cliente: nome_cliente,
                email: email_cliente
            }
        });
    });
});

// 📝 Newsletter
app.post('/api/newsletter', (req, res) => {
    const { email } = req.body;
    
    if (!email || !email.includes('@')) {
        return res.status(400).json({ 
            success: false, 
            error: 'Email inválido' 
        });
    }

    const sql = `
        INSERT OR REPLACE INTO newsletter_inscritos (email, ativo, data_inscricao) 
        VALUES (?, TRUE, CURRENT_TIMESTAMP)
    `;
    
    db.run(sql, [email], function(err) {
        if (err) {
            console.error('❌ Erro newsletter:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao salvar inscrição' 
            });
        }
        
        addLog('newsletter_inscricao', `Novo inscrito: ${email}`);
        console.log(`✅ Newsletter inscrito: ${email}`);
        
        res.json({ 
            success: true, 
            message: 'Inscrito com sucesso na newsletter!' 
        });
    });
});

// 📊 Estatísticas
app.get('/api/stats', (req, res) => {
    const queries = {
        total_sites: "SELECT COUNT(*) as count FROM sites_personalizados",
        sites_pendentes: "SELECT COUNT(*) as count FROM sites_personalizados WHERE status = 'pendente'",
        sites_concluidos: "SELECT COUNT(*) as count FROM sites_personalizados WHERE status = 'concluido'",
        total_inscritos: "SELECT COUNT(*) as count FROM newsletter_inscritos WHERE ativo = TRUE",
        sites_hoje: "SELECT COUNT(*) as count FROM sites_personalizados WHERE DATE(data_criacao) = DATE('now')"
    };

    const results = {};
    let completed = 0;
    const totalQueries = Object.keys(queries).length;

    Object.keys(queries).forEach(key => {
        db.get(queries[key], [], (err, row) => {
            if (!err) {
                results[key] = row.count;
            } else {
                results[key] = 0;
                console.error(`Erro na query ${key}:`, err);
            }
            
            completed++;
            if (completed === totalQueries) {
                // Adicionar distribuição por estilo
                db.all(`
                    SELECT estilo_escolhido, COUNT(*) as count 
                    FROM sites_personalizados 
                    GROUP BY estilo_escolhido
                `, [], (err, rows) => {
                    if (!err) {
                        results.estilos = rows;
                    }
                    res.json(results);
                });
            }
        });
    });
});

// 📋 Listar todos os sites
app.get('/api/sites', (req, res) => {
    const { limit = 10, status = 'todos' } = req.query;
    let sql = `SELECT * FROM sites_personalizados `;
    const params = [];

    if (status && status !== 'todos') {
        sql += ` WHERE status = ? `;
        params.push(status);
    }

    sql += ` ORDER BY data_criacao DESC LIMIT ? `;
    params.push(parseInt(limit));

    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error('❌ Erro ao buscar sites:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// 🔍 Buscar site por ID
app.get('/api/sites/:id', (req, res) => {
    const { id } = req.params;
    
    db.get(`SELECT * FROM sites_personalizados WHERE id = ?`, [id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        if (!row) {
            return res.status(404).json({ error: 'Site não encontrado' });
        }
        
        res.json(row);
    });
});

// 👁️ Marcar site como visualizado
app.patch('/api/sites/:id/visualizado', (req, res) => {
    const { id } = req.params;
    
    db.run(
        `UPDATE sites_personalizados SET visualizado = TRUE WHERE id = ?`,
        [id],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ success: true, message: 'Site marcado como visualizado' });
        }
    );
});

// ✏️ Atualizar status do site
app.patch('/api/sites/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    const statusValidos = ['pendente', 'em_desenvolvimento', 'concluido', 'entregue'];
    
    if (!statusValidos.includes(status)) {
        return res.status(400).json({ error: 'Status inválido' });
    }

    db.run(
        `UPDATE sites_personalizados SET status = ? WHERE id = ?`,
        [status, id],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            
            addLog('status_alterado', `Status alterado para: ${status}`, id);
            res.json({ success: true, message: `Status atualizado para ${status}` });
        }
    );
});

// 🗑️ Deletar site
app.delete('/api/sites/:id', (req, res) => {
    const { id } = req.params;
    
    db.get(`SELECT titulo_site FROM sites_personalizados WHERE id = ?`, [id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        db.run(`DELETE FROM sites_personalizados WHERE id = ?`, [id], function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            
            if (row) {
                addLog('site_deletado', `Site deletado: ${row.titulo_site}`, id);
            }
            
            res.json({ 
                success: true, 
                message: 'Site deletado com sucesso',
                deleted_id: id
            });
        });
    });
});

// 📜 Logs de atividade
app.get('/api/logs', (req, res) => {
    const { limit = 50 } = req.query;
    
    db.all(`
        SELECT l.*, s.titulo_site 
        FROM logs_ativades l 
        LEFT JOIN sites_personalizados s ON l.site_id = s.id 
        ORDER BY l.data_acao DESC 
        LIMIT ?
    `, [parseInt(limit)], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// 🔄 Health check
app.get('/api/health', (req, res) => {
    db.get('SELECT 1 as health', [], (err, row) => {
        if (err) {
            return res.status(500).json({ 
                status: 'error', 
                message: 'Database connection failed',
                error: err.message 
            });
        }
        
        res.json({ 
            status: 'healthy', 
            timestamp: new Date().toISOString(),
            database: 'connected'
        });
    });
});

// 📈 Estatísticas detalhadas
app.get('/api/estatisticas/detalhadas', (req, res) => {
    const queries = {
        total_sites: "SELECT COUNT(*) as count FROM sites_personalizados",
        sites_por_status: `
            SELECT status, COUNT(*) as count 
            FROM sites_personalizados 
            GROUP BY status
        `,
        sites_por_estilo: `
            SELECT estilo_escolhido, COUNT(*) as count 
            FROM sites_personalizados 
            GROUP BY estilo_escolhido
        `,
        sites_ultimos_7_dias: `
            SELECT DATE(data_criacao) as data, COUNT(*) as count 
            FROM sites_personalizados 
            WHERE data_criacao >= DATE('now', '-7 days') 
            GROUP BY DATE(data_criacao) 
            ORDER BY data DESC
        `,
        top_clientes: `
            SELECT nome_cliente, email_cliente, COUNT(*) as sites_count 
            FROM sites_personalizados 
            GROUP BY email_cliente 
            ORDER BY sites_count DESC 
            LIMIT 10
        `
    };

    const results = {};
    let completed = 0;
    const totalQueries = Object.keys(queries).length;

    Object.keys(queries).forEach(key => {
        if (key === 'sites_por_status' || key === 'sites_por_estilo' || 
            key === 'sites_ultimos_7_dias' || key === 'top_clientes') {
            
            db.all(queries[key], [], (err, rows) => {
                if (!err) {
                    results[key] = rows;
                } else {
                    results[key] = [];
                    console.error(`Erro na query ${key}:`, err);
                }
                
                completed++;
                if (completed === totalQueries) {
                    res.json(results);
                }
            });
        } else {
            db.get(queries[key], [], (err, row) => {
                if (!err) {
                    results[key] = row.count;
                } else {
                    results[key] = 0;
                    console.error(`Erro na query ${key}:`, err);
                }
                
                completed++;
                if (completed === totalQueries) {
                    res.json(results);
                }
            });
        }
    });
});

// 🎯 Rota para servir arquivos estáticos do admin
app.get('/admin/*', (req, res) => {
    res.sendFile(join(__dirname, 'admin', 'index.html'));
});

// ❌ Rota 404 para APIs não encontradas
app.use('/api/*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint da API não encontrado',
        path: req.originalUrl
    });
});

// ❌ Rota 404 para páginas não encontradas
app.use('*', (req, res) => {
    res.status(404).sendFile(join(__dirname, 'public', 'index.html'));
});

// 🚀 Iniciar servidor
app.listen(PORT, () => {
    console.log(`🎉 Servidor Tiger Tech Code rodando!`);
    console.log(`📍 Frontend: http://localhost:${PORT}`);
    console.log(`🔧 Admin: http://localhost:${PORT}/admin`);
    console.log(`📊 API: http://localhost:${PORT}/api/stats`);
    console.log(`💾 Banco de dados: tiger_tech.db`);
    console.log(`🔄 Health Check: http://localhost:${PORT}/api/health`);
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
    console.error('❌ Erro não capturado:', error);
    addLog('erro_servidor', `Erro não capturado: ${error.message}`);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Promise rejeitada não tratada:', reason);
    addLog('erro_promise', `Promise rejeitada: ${reason}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('🔄 Encerrando servidor...');
    db.close((err) => {
        if (err) {
            console.error('❌ Erro ao fechar banco:', err);
        } else {
            console.log('✅ Banco de dados fechado.');
        }
        process.exit(0);
    });
});

process.on('SIGTERM', () => {
    console.log('🔄 Recebido SIGTERM, encerrando...');
    db.close();
    process.exit(0);
});