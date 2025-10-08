# Nintendo News Hub

Agregador de notícias da Nintendo com geração automática de resumos otimizados para Instagram.

## Descrição

O **Nintendo News Hub** é uma aplicação web que agrega notícias relacionadas à Nintendo de diversas fontes online, traduz automaticamente para o Português do Brasil e permite a geração de resumos otimizados para publicação no Instagram.

## Funcionalidades

- **Scraping Automático**: Busca notícias de múltiplas fontes especializadas em Nintendo
- **Tradução Automática**: Traduz notícias do inglês para português brasileiro usando OpenAI
- **Geração de Resumos**: Cria resumos detalhados e otimizados para Instagram com hashtags relevantes
- **Interface Responsiva**: Frontend React com design moderno e intuitivo
- **Limite de Caracteres**: Resumos limitados a 1800 caracteres (excluindo hashtags)
- **Hashtags Otimizadas**: Geração automática de 10 hashtags relevantes para cada resumo

## Tecnologias

### Backend
- Python 3.11
- Flask
- SQLAlchemy + SQLite
- BeautifulSoup4
- Selenium
- OpenAI API

### Frontend
- React
- Vite
- Tailwind CSS
- shadcn/ui

## Estrutura do Projeto

```
nintendo_news_app/
├── backend/
│   ├── src/
│   │   ├── main.py
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scraper.py
│   │   └── translator.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   └── App.jsx
│   └── package.json
└── ARCHITECTURE.md
```

## Instalação

### Backend

```bash
cd backend
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
```

## Configuração

Crie um arquivo `.env` no diretório `backend` com:

```
OPENAI_API_KEY=sua_chave_aqui
```

## Execução

### Backend

```bash
cd backend
python3.11 src/main.py
```

### Frontend

```bash
cd frontend
npm run dev
```

## Deploy

- **Frontend**: Vercel
- **Backend**: Requer configuração manual em plataforma de hospedagem (Railway, Render, etc.)

## Documentação

Para mais detalhes sobre a arquitetura, consulte [ARCHITECTURE.md](ARCHITECTURE.md).

## Autor

Desenvolvido com assistência de Manus AI

## Licença

MIT
