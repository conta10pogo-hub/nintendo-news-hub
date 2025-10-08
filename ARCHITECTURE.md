# Arquitetura da Aplicação Nintendo News Hub

## 1. Visão Geral

A aplicação **Nintendo News Hub** é uma ferramenta web projetada para agregar notícias relacionadas à Nintendo de diversas fontes online, traduzi-las para o Português do Brasil, armazená-las e permitir a geração de resumos otimizados para publicação no Instagram. A aplicação opera com um backend em Flask e um frontend em React, garantindo uma interface de usuário responsiva e um processamento de dados eficiente.

## 2. Componentes da Aplicação

### 2.1. Backend (Flask)

O backend é construído com o framework Flask e é responsável pelas seguintes funcionalidades:

*   **Scraping de Notícias**: Utiliza bibliotecas como `BeautifulSoup` e `requests` para navegar pelos sites de notícias especificados (`coelhonews.com`, `mynintendonews.com`, `nintendolife.com`) e extrair informações relevantes, incluindo o **título, URL, data de publicação, fonte e o conteúdo completo da notícia**.
*   **Tradução**: Integra-se com a API da OpenAI para traduzir automaticamente o conteúdo das notícias (título e conteúdo completo) para o Português do Brasil, caso a notícia original não esteja nesse idioma.
*   **Armazenamento de Dados**: Utiliza `SQLAlchemy` com `SQLite` como banco de dados para persistir as notícias e os resumos gerados. O modelo de dados inclui `News` (para as notícias agregadas) e `Summary` (para os resumos do Instagram).
    *   **Geração de Resumos**: Emprega a API da OpenAI para gerar resumos detalhados e atraentes das notícias, otimizados para o Instagram. A lógica de geração garante que os resumos sejam formatados em **múltiplos parágrafos** para melhor legibilidade e incluam **exatamente 10 hashtags otimizadas e relevantes** para maior alcance. A geração utiliza o **conteúdo completo da notícia** para criar resumos densos e informativos.
*   **API RESTful**: Expõe endpoints para o frontend consumir, permitindo buscar notícias, gerar resumos, editar resumos e gerenciar o agendamento.
*   **Agendamento**: Um script Python (`run_scraper.py`) é configurado para ser executado diariamente às 23h, acionando o processo de scraping e tradução de novas notícias.

### 2.2. Frontend (React)

O frontend é desenvolvido com React e oferece uma interface de usuário interativa para:

*   **Visualização de Notícias**: Exibe as notícias agregadas em um formato de fácil leitura, com informações como título, fonte, data e um preview do conteúdo.
*   **Geração e Gerenciamento de Resumos**: Permite ao usuário selecionar uma notícia e gerar um resumo para Instagram. Os resumos gerados podem ser visualizados, editados, regenerados ou excluídos através da interface.
*   **Interação com a API**: Consome os endpoints da API RESTful do backend para todas as operações de dados.
*   **Design Responsivo**: Utiliza `shadcn/ui` para componentes de UI, garantindo uma experiência de usuário consistente em diferentes dispositivos.

## 3. Fluxo de Dados

1.  **Agendamento/Manual**: O script `run_scraper.py` (agendado diariamente) ou uma ação manual do usuário no frontend (`/api/news/scrape`) inicia o processo de scraping.
2.  **Scraping**: O módulo `scraper_improved.py` visita os sites de notícias, extrai o título, URL, data, fonte e o **conteúdo completo** de cada notícia.
3.  **Filtragem**: As notícias são filtradas para garantir que sejam relevantes para a Nintendo.
4.  **Tradução**: O módulo `translator.py` traduz o título e o **conteúdo completo** para Português do Brasil, se necessário.
5.  **Armazenamento**: As notícias processadas são salvas no banco de dados SQLite.
6.  **Exibição no Frontend**: O frontend busca as notícias do backend e as exibe na interface.
7.  **Geração de Resumo**: Quando o usuário solicita, o backend utiliza o **conteúdo completo da notícia** e a API da OpenAI para gerar um resumo otimizado para Instagram.
8.  **Gerenciamento de Resumo**: O usuário pode editar, regenerar ou excluir os resumos gerados, que são armazenados no banco de dados.

## 4. Estrutura de Diretórios

```
nintendo_news_app/
├── ARCHITECTURE.md
├── backend/
│   ├── venv/
│   ├── src/
│   │   ├── main.py
│   │   ├── models/
│   │   │   └── news.py
│   │   ├── routes/
│   │   │   └── news.py
│   │   ├── scraper.py
│   │   ├── scraper_improved.py
│   │   └── translator.py
│   ├── requirements.txt
│   ├── run_scraper.py
│   └── server.log
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── ... (outros componentes React)
│   ├── index.html
│   ├── package.json
│   └── ... (outros arquivos do projeto React)
└── clear_db.py
```

## 5. Tecnologias Utilizadas

*   **Backend**: Python, Flask, SQLAlchemy, SQLite, BeautifulSoup, Requests, OpenAI API.
*   **Frontend**: React, JavaScript, HTML, CSS, shadcn/ui.
*   **Outros**: `manus-create-flask-app`, `manus-create-react-app`, `manus-expose-port`.

## 6. Melhorias Implementadas

*   **Extração de Conteúdo Completo**: O módulo de scraping foi aprimorado para extrair o conteúdo integral das notícias, garantindo que todas as informações relevantes estejam disponíveis para a geração de resumos.
*   **Resumos Mais Densos e Coerentes**: A lógica de geração de resumos foi ajustada para utilizar o conteúdo completo da notícia, resultando em resumos **significativamente mais ricos em detalhes, coerentes e com maior valor informativo** para o Instagram. Os resumos são gerados com **formatação em parágrafos** (3-5 parágrafos de 2-4 frases cada, separados por linhas em branco) para melhorar a legibilidade.
*   **Geração Otimizada e Precisa de Hashtags**: A API gera **exatamente 10 hashtags** altamente relevantes e otimizadas para rankeamento no Instagram, incluindo termos específicos da notícia, genéricos de Nintendo e gaming, e em português/inglês para maior alcance.
*   **Priorização de Scraping**: Implementada lógica para priorizar a busca de notícias do `coelhonews.com` (por ser em PT-BR) e, caso não haja notícias suficientes, buscar em `mynintendonews.com` e `nintendolife.com`. As notícias são ordenadas por tamanho de conteúdo para garantir que as mais completas sejam exibidas primeiro.
*   **Scraping do Coelho News com Selenium**: O scraper foi atualizado para utilizar Selenium, permitindo a extração bem-sucedida de notícias do `coelhonews.com`, mesmo com seu carregamento dinâmico via JavaScript. Isso garante que o site de notícias em português seja priorizado e seu conteúdo seja devidamente capturado.

## 7. Melhorias e Considerações Futuras

*   **Otimização de Performance**: Implementar cache para resultados de scraping e tradução para reduzir o tempo de resposta e o consumo de recursos.
*   **Autenticação de Usuários**: Adicionar um sistema de autenticação para gerenciar usuários e suas notícias/resumos.
*   **Interface de Agendamento**: Criar uma interface no frontend para que o usuário possa configurar o agendamento de busca de notícias.
*   **Internacionalização**: Permitir que a aplicação suporte múltiplos idiomas para a interface e tradução.

---

**Autor**: Manus AI
**Data**: 07 de Outubro de 2025
