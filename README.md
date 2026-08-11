# 🎸 SwingTropical - Site com Painel de Controle

Sistema completo de website para banda de eventos com painel administrativo integrado.

---

## 📦 O QUE FOI CRIADO

### ✅ Site Principal (Frontend)
- **index.html** - Página principal do site
- **style.css** - Estilos modernos e responsivos
- **script.js** - Funcionalidades dinâmicas

### ✅ Painel Administrativo
- **admin.html** - Interface de gerenciamento
- **admin.css** - Estilos do painel
- **admin.js** - Lógica de administração

### ✅ Sistema de Configuração
- **config.js** - Gerenciamento de dados (localStorage)

---

## 🚀 COMO USAR

### 1️⃣ PUBLICAR O SITE

**Opção A: Hospedagem Grátis (Netlify/Vercel)**
1. Faça upload de todos os arquivos
2. Configure domínio (se desejar)
3. Pronto!

**Opção B: Hospedagem Tradicional**
1. Acesse seu painel de hospedagem
2. Faça upload via FTP ou File Manager
3. Configure DNS se usar domínio próprio

---

### 2️⃣ ACESSAR O PAINEL ADMINISTRATIVO

1. **Acesse:** `seusite.com/admin.html`

2. **Senha padrão:** `swingtropical2026`

3. **⚠️ IMPORTANTE:** Altere a senha na aba "Configurações"!

---

## 🎛️ FUNCIONALIDADES DO PAINEL

### 📸 ABA: IMAGENS
Configure todas as imagens do site sem mexer no código:
- ✅ Imagem principal (Hero Background)
- ✅ Logo da banda (opcional)
- ✅ 7 fotos da galeria
- ✅ Preview em tempo real

**Como usar:**
1. Cole a URL da imagem
2. Veja o preview
3. Clique em "Salvar Imagens"

---

### 💰 ABA: PACOTES
Gerencie os 7 pacotes de serviços:
- ✅ Ativar/desativar pacotes
- ✅ Editar nome e preço
- ✅ Adicionar badges ("MAIS VENDIDO", etc)
- ✅ Descrição curta
- ✅ Lista de itens inclusos

**Como usar:**
1. Edite os campos desejados
2. Use checkbox "Ativo" para mostrar/esconder
3. Clique em "Salvar Pacotes"

---

### 📱 ABA: CONTATO
Configure informações de contato:
- ✅ WhatsApp (com validação automática)
- ✅ Email
- ✅ Instagram
- ✅ Botão "Testar WhatsApp"

**Formato WhatsApp:** `55` + `DDD` + `número`  
Exemplo: `5511987654321`

---

### 📝 ABA: TEXTOS
Edite todo o conteúdo textual:
- ✅ Headline principal
- ✅ Subheadline
- ✅ Texto "Sobre nós"
- ✅ Badge de urgência ("Últimas vagas!")
- ✅ Texto da promoção
- ✅ 3 depoimentos de clientes

**Dica:** Use emojis para destacar mensagens! 🔥⭐🎉

---

### ⚙️ ABA: CONFIGURAÇÕES
Gerenciamento avançado:
- 🔐 Alterar senha do painel
- 📥 Exportar configurações (backup)
- 📤 Importar configurações
- 🔄 Resetar para padrão

---

## 📋 CONFIGURAÇÃO INICIAL (Passo a Passo)

### ✅ ETAPA 1: Configurar WhatsApp

1. Acesse o painel: `admin.html`
2. Vá em "Contato"
3. Digite seu WhatsApp: `5511987654321` (exemplo)
4. Clique "Testar WhatsApp" para validar
5. Salve

### ✅ ETAPA 2: Adicionar Imagens

**Suas imagens:**
1. Faça upload em um serviço (Imgur, Cloudinary, etc)
2. Copie a URL da imagem
3. Cole no painel na aba "Imagens"
4. Salve

**Imagens temporárias:**
- O sistema já vem com imagens do Unsplash
- Substitua quando tiver as suas próprias

### ✅ ETAPA 3: Ajustar Pacotes e Preços

1. Aba "Pacotes"
2. Edite nome, preço, descrição
3. Ajuste itens inclusos (um por linha)
4. Adicione badges nos principais ("⭐ MAIS VENDIDO")
5. Salve

### ✅ ETAPA 4: Personalizar Textos

1. Aba "Textos"
2. Edite headline, subheadline
3. Ajuste texto "Sobre nós"
4. Configure promoções/urgência
5. Edite depoimentos
6. Salve

---

## 🔒 SEGURANÇA

### ⚠️ IMPORTANTE

1. **Altere a senha padrão** imediatamente!
2. **Não compartilhe** a URL do painel (`admin.html`)
3. **Faça backup** das configurações regularmente
4. **Sessão expira** em 30min de inatividade

### 🛡️ Proteção Adicional (Opcional)

Se quiser proteger `admin.html` via servidor:

**Apache (.htaccess):**
```apache
<Files "admin.html">
    AuthType Basic
    AuthName "Área Restrita"
    AuthUserFile /caminho/.htpasswd
    Require valid-user
</Files>
```

**Nginx:**
```nginx
location /admin.html {
    auth_basic "Área Restrita";
    auth_basic_user_file /caminho/.htpasswd;
}
```

---

## 📊 COMO FUNCIONA O SISTEMA

### Fluxo de Dados

```
┌─────────────────┐
│  admin.html     │ ← Você edita aqui
│  (Painel Admin) │
└────────┬────────┘
         │
         ↓ Salva no navegador
┌─────────────────┐
│  localStorage   │ ← Dados armazenados
│  (Navegador)    │
└────────┬────────┘
         │
         ↓ Carrega dados
┌─────────────────┐
│  index.html     │ ← Site público
│  (Site Público) │
└─────────────────┘
```

### Armazenamento

- ✅ Todas as configurações ficam no **localStorage** do navegador
- ✅ Dados persistem mesmo após fechar o navegador
- ✅ Cada visitante (navegador) tem seus próprios dados
- ✅ Para compartilhar: use Exportar/Importar

---

## 🎨 PERSONALIZAÇÕES AVANÇADAS

### Adicionar Logo

1. Aba "Imagens" → Logo
2. Cole URL da logo (PNG transparente recomendado)
3. Salve
4. Logo aparecerá no rodapé

### Mudar Cores do Site

Edite `style.css` (variáveis CSS):
```css
:root {
    --primary: #7c3aed;    /* Roxo principal */
    --secondary: #3b82f6;  /* Azul */
    --accent: #f59e0b;     /* Laranja */
}
```

### Adicionar Mais Pacotes

Edite `config.js` → `packages` array e adicione mais objetos.

---

## 🐛 RESOLUÇÃO DE PROBLEMAS

### ❌ "Imagens não aparecem"

**Causa:** URLs inválidas ou imagens bloqueadas por CORS  
**Solução:**
1. Use serviços como Imgur, Cloudinary
2. Verifique se URL termina em `.jpg`, `.png`, etc
3. Teste URL no navegador antes

### ❌ "WhatsApp não abre"

**Causa:** Formato de número incorreto  
**Solução:**
1. Use formato: `5511987654321`
2. Não use espaços, parênteses ou traços
3. Clique "Testar WhatsApp" para validar

### ❌ "Esqueci a senha do painel"

**Solução:**
1. Abra Console do navegador (F12)
2. Digite: `localStorage.removeItem('adminPassword')`
3. Recarregue a página
4. Senha volta para padrão: `swingtropical2026`

### ❌ "Configurações sumiram"

**Causa:** localStorage foi limpo  
**Solução:**
1. Sempre faça backup via "Exportar Configurações"
2. Importe o backup via "Importar Configurações"

---

## 📱 FORMULÁRIO DE CONTATO

### Como Funciona

1. Cliente preenche formulário no site
2. Clica "Enviar pelo WhatsApp"
3. Abre WhatsApp com mensagem pré-formatada
4. Cliente envia para você

### Formato da Mensagem

```
*Olá! Gostaria de um orçamento para:*

👤 *Nome:* João Silva
📱 *Telefone:* (11) 98765-4321
📧 *Email:* joao@email.com
📅 *Data do Evento:* 15/07/2026
📦 *Pacote:* Banda Completa

💬 *Mensagem:*
Formatura de Medicina, 300 pessoas
```

---

## 🎯 DICAS PARA MELHOR CONVERSÃO

### 📸 Imagens

- ✅ Use fotos reais dos seus eventos
- ✅ Mostre a banda tocando
- ✅ Mostre público animado
- ✅ Qualidade alta (mín 1920x1080)

### 💰 Preços

- ✅ Seja transparente nos valores
- ✅ Use badges em promoções
- ✅ Destaque o "Mais Vendido"

### 📝 Textos

- ✅ Use linguagem emocional
- ✅ Mencione clientes renomados
- ✅ Crie urgência ("Últimas vagas!")

### 🎁 Depoimentos

- ✅ Use nomes reais
- ✅ Especifique tipo de evento
- ✅ Seja autêntico

---

## 🔄 BACKUP E MIGRAÇÃO

### Fazer Backup

1. Acesse painel → Aba "Configurações"
2. Clique "Exportar JSON"
3. Salve arquivo em local seguro
4. Faça isso SEMANALMENTE!

### Restaurar Backup

1. Acesse painel → Aba "Configurações"
2. Clique "Escolher arquivo"
3. Selecione o JSON exportado
4. Clique "Importar JSON"

### Migrar para Outro Site

1. Exporte configurações do site antigo
2. Publique arquivos no site novo
3. Acesse painel do site novo
4. Importe o arquivo JSON

---

## 📞 SUPORTE

### Recursos Adicionais

- 📚 Documentação completa neste README
- 🎥 Tutoriais em vídeo (criar depois)
- 💬 Comunidade/Suporte (definir canal)

### Contato Desenvolvedor

Para customizações avançadas ou suporte técnico, entre em contato.

---

## ✅ CHECKLIST FINAL

Antes de divulgar o site, verifique:

- [ ] WhatsApp configurado e testado
- [ ] Email e Instagram atualizados
- [ ] Todas as imagens substituídas
- [ ] Preços dos pacotes corretos
- [ ] Textos revisados (sem erros)
- [ ] Senha do painel alterada
- [ ] Backup das configurações feito
- [ ] Site testado em mobile
- [ ] Formulário testado (envia WhatsApp)
- [ ] Todas as seções preenchidas

---

## 🎉 PRONTO!

Seu site está configurado e pronto para receber clientes!

**Próximos passos:**
1. Configure campanhas de anúncios
2. Direcione tráfego para o site
3. Monitore leads pelo WhatsApp
4. Atualize fotos conforme faz eventos
5. Ajuste preços e promoções pelo painel

---

## 📄 ESTRUTURA DE ARQUIVOS

```
/
├── index.html          → Site principal
├── admin.html          → Painel administrativo
├── config.js           → Sistema de configuração
├── style.css           → Estilos do site
├── script.js           → Funcionalidades do site
├── admin.css           → Estilos do painel
├── admin.js            → Lógica do painel
└── README.md           → Este arquivo
```

---

**Versão:** 1.0.0  
**Data:** Fevereiro 2026  
**Desenvolvido para:** SwingTropical

---

## 🚀 BOA SORTE COM SUAS VENDAS!

Qualquer dúvida, consulte este README ou entre em contato.
