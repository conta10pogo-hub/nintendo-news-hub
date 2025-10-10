import * as cheerio from 'cheerio';
import { db } from '@/lib/db';

interface NewsItem {
  title: string;
  content: string;
  source: string;
  url: string;
  imageUrl?: string;
  publishedDate: Date;
  needsTranslation: boolean;
}

export class NewsScraper {
  private headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  };

  private async fetchUrl(url: string): Promise<string> {
    try {
      const response = await fetch(url, {
        headers: this.headers,
        timeout: 15000
      });
      return await response.text();
    } catch (error) {
      console.error(`Error fetching ${url}:`, error);
      throw error;
    }
  }

  private extractFullArticle(html: string): string {
    const $ = cheerio.load(html);
    
    // Remove unwanted elements
    $('script, style, nav, footer, header, aside, iframe, .ads, .advertisement').remove();
    
    // Try to find main article content
    let articleContent = 
      $('article').first() ||
      $('div[class*="post-content"], div[class*="article-content"], div[class*="entry-content"], div[class*="content"], div[class*="post-body"], div[class*="article-body"]').first() ||
      $('div[id*="content"], div[id*="article"], div[id*="post"]').first();
    
    if (!articleContent.length) {
      // Fallback: get all paragraphs from body
      articleContent = $('body');
    }
    
    if (articleContent.length) {
      // Extract all paragraphs
      const paragraphs = articleContent.find('p').map((_, el) => {
        return $(el).text().trim();
      }).get().filter(text => text.length > 0);
      
      let fullText = paragraphs.join('\n\n');
      
      // Clean up text
      fullText = fullText.replace(/\s+/g, ' ');
      fullText = fullText.replace(/\n\s*\n/g, '\n\n');
      
      return fullText.trim();
    }
    
    return "";
  }

  private async scrapeCoelhoNews(): Promise<NewsItem[]> {
    try {
      console.log("🔍 Buscando notícias do Coelho News (coelhonews.doubledventure.com)...");
      
      const newsList: NewsItem[] = [];
      const maxPages = 5; // Limitar a 5 páginas para não sobrecarregar
      
      for (let page = 1; page <= maxPages; page++) {
        const url = page === 1 ? 'https://coelhonews.doubledventure.com/' : `https://coelhonews.doubledventure.com/page/${page}/`;
        
        console.log(`📄 Buscando página ${page}: ${url}`);
        
        const html = await this.fetchUrl(url);
        const $ = cheerio.load(html);
        
        // Encontrar todos os artigos na página atual
        const articles = $('li.wp-block-post');
        
        console.log(`📰 Página ${page}: Encontrados ${articles.length} artigos`);
        
        if (articles.length === 0) {
          console.log(`⚠️ Página ${page} não contém artigos, encerrando busca.`);
          break;
        }
        
        for (let i = 0; i < articles.length; i++) {
          try {
            const article = $(articles[i]);
            
            // Extrair título
            const titleElem = article.find('h2.wp-block-post-title a').first();
            if (!titleElem.length) {
              console.log(`⚠️ Artigo ${i + 1} da página ${page} sem título, pulando...`);
              continue;
            }
            
            const title = titleElem.text().trim();
            const articleUrl = titleElem.attr('href');
            
            if (!title || !articleUrl) {
              console.log(`⚠️ Artigo ${i + 1} da página ${page} sem título ou URL, pulando...`);
              continue;
            }
            
            // Verificar se este artigo já foi adicionado nesta sessão (evitar duplicatas na mesma execução)
            const alreadyExists = newsList.some(item => item.url === articleUrl || item.title === title);
            if (alreadyExists) {
              console.log(`⚠️ Artigo já processado nesta sessão: ${title.substring(0, 50)}...`);
              continue;
            }
            
            // Extrair imagem
            let imageUrl = null;
            const imgElem = article.find('figure.wp-block-post-featured-image img').first();
            if (imgElem.length) {
              imageUrl = imgElem.attr('src') || imgElem.attr('data-src');
            }
            
            // Extrair data de publicação da URL (método principal)
            let publishedDate = new Date();
            
            // Padrão de URL: https://coelhonews.doubledventure.com/AAAA/MM/DD/titulo/
            const urlDateMatch = articleUrl.match(/\/(\d{4})\/(\d{2})\/(\d{2})\//);
            if (urlDateMatch) {
              const [, year, month, day] = urlDateMatch;
              publishedDate = new Date(`${year}-${month}-${day}T12:00:00.000Z`);
            } else {
              // Fallback: extrair data do elemento time
              const dateElem = article.find('time.wp-block-post-date').first();
              if (dateElem.length) {
                const datetime = dateElem.attr('datetime');
                if (datetime) {
                  publishedDate = new Date(datetime);
                }
              }
            }
            
            console.log(`📄 Extraindo: ${title.substring(0, 70)}...`);
            
            // Buscar conteúdo completo do artigo
            const articleHtml = await this.fetchUrl(articleUrl);
            const article$ = cheerio.load(articleHtml);
            
            // Estratégias para extrair conteúdo completo
            let contentToUse = '';
            
            // 1. Tentar encontrar o conteúdo principal no artigo individual
            const mainContent = article$('.entry-content, .wp-block-post-content, .post-content, .article-content, .content').first();
            if (mainContent.length) {
              // Extrair todos os parágrafos, removendo links e elementos indesejados
              const paragraphs = mainContent.find('p').map((_, el) => {
                const p = article$(el);
                // Remover links de afiliados e elementos indesejados
                p.find('a[href*="devzapp"], a[href*="nintendobarato"], a[href*="nuuvem"]').remove();
                return p.text().trim();
              }).get().filter(text => text.length > 0);
              
              contentToUse = paragraphs.join('\n\n');
            }
            
            // 2. Se não encontrou, tentar todos os parágrafos do body
            if (!contentToUse || contentToUse.length < 100) {
              const allParagraphs = article$('body p').map((_, el) => {
                const p = article$(el);
                p.find('a[href*="devzapp"], a[href*="nintendobarato"], a[href*="nuuvem"]').remove();
                return p.text().trim();
              }).get().filter(text => text.length > 0);
              
              contentToUse = allParagraphs.join('\n\n');
            }
            
            // 3. Se ainda não encontrou, tentar extrair de divs de conteúdo
            if (!contentToUse || contentToUse.length < 100) {
              const contentDivs = article$('div[class*="content"], div[class*="post"], div[class*="article"]').map((_, el) => {
                const div = article$(el);
                div.find('a[href*="devzapp"], a[href*="nintendobarato"], a[href*="nuuvem"]').remove();
                return div.text().trim();
              }).get();
              
              contentToUse = contentDivs.join('\n\n');
            }
            
            // Limpar conteúdo
            contentToUse = contentToUse.replace(/\s+/g, ' ');
            contentToUse = contentToUse.replace(/\n\s*\n/g, '\n\n');
            
            // Remover linhas com links de afiliados ou conteúdo indesejado
            const unwantedPatterns = [
              /quer comprar seu pro controller/i,
              /nintendo barato/i,
              /nuuvem/i,
              /envie uma mensagem no whatsapp/i,
              /faça parte dos grupos de ofertas/i,
              /garanta o seu nintendo switch 2/i,
              /como economizar na hora de comprar jogos/i
            ];
            
            const lines = contentToUse.split('\n');
            const filteredLines = lines.filter(line => {
              return !unwantedPatterns.some(pattern => pattern.test(line));
            });
            
            contentToUse = filteredLines.join('\n').trim();
            
            if (contentToUse && contentToUse.length > 100) {
              newsList.push({
                title,
                content: contentToUse,
                source: 'Coelho News',
                url: articleUrl,
                imageUrl,
                publishedDate,
                needsTranslation: false
              });
              console.log(`✅ Notícia extraída: ${title.substring(0, 50)}... (${contentToUse.length} chars)`);
            } else {
              console.log(`⚠️ Conteúdo insuficiente (${contentToUse?.length || 0} chars), pulando...`);
            }
            
          } catch (error) {
            console.error(`❌ Erro ao processar artigo ${i + 1} da página ${page}:`, error);
            continue;
          }
        }
        
        // Pequena pausa entre páginas para não sobrecarregar o servidor
        if (page < maxPages) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      console.log(`✅ Coelho News: ${newsList.length} notícias extraídas com sucesso de ${maxPages} páginas`);
      return newsList;
      
    } catch (error) {
      console.error(`❌ Erro ao fazer scraping do Coelho News:`, error);
      return [];
    }
  }

  private async scrapeMyNintendoNews(): Promise<NewsItem[]> {
    try {
      console.log("🔍 Buscando notícias do My Nintendo News...");
      
      const html = await this.fetchUrl('https://mynintendonews.com/');
      const $ = cheerio.load(html);
      
      const newsList: NewsItem[] = [];
      
      // Find articles
      const articles = $('article, div[class*="post"], div[class*="article"]').slice(0, 10);
      
      for (let i = 0; i < articles.length; i++) {
        try {
          const article = $(articles[i]);
          
          // Extract title
          const titleElem = article.find('h1, h2, h3').first();
          if (!titleElem.length) continue;
          
          const title = titleElem.text().trim();
          
          // Extract link
          const linkElem = titleElem.find('a[href]').first() || article.find('a[href]').first();
          if (!linkElem.length) continue;
          
          let link = linkElem.attr('href');
          if (!link?.startsWith('http')) {
            link = `https://mynintendonews.com${link}`;
          }
          
          if (!link) continue;
          
          // Extract image
          const imgElem = article.find('img[src]').first();
          const imageUrl = imgElem.attr('src');
          
          // Extract full content
          console.log(`Extraindo conteúdo completo de: ${title.substring(0, 50)}...`);
          const articleHtml = await this.fetchUrl(link);
          const fullContent = this.extractFullArticle(articleHtml);
          
          if (fullContent && fullContent.length > 50) {
            newsList.push({
              title,
              content: fullContent,
              source: 'My Nintendo News',
              url: link,
              imageUrl,
              publishedDate: new Date(),
              needsTranslation: true
            });
          }
          
        } catch (error) {
          console.error(`Erro ao processar artigo do My Nintendo News:`, error);
          continue;
        }
      }
      
      return newsList;
    } catch (error) {
      console.error(`Erro ao fazer scraping do My Nintendo News:`, error);
      return [];
    }
  }

  private async scrapeNintendoLife(): Promise<NewsItem[]> {
    try {
      console.log("🔍 Buscando notícias do Nintendo Life...");
      
      const html = await this.fetchUrl('https://www.nintendolife.com/news');
      const $ = cheerio.load(html);
      
      const newsList: NewsItem[] = [];
      
      // Find articles
      const articles = $('article, div[class*="article"], div[class*="post"]').slice(0, 10);
      
      for (let i = 0; i < articles.length; i++) {
        try {
          const article = $(articles[i]);
          
          // Extract title
          const titleElem = article.find('h1, h2, h3').first();
          if (!titleElem.length) continue;
          
          const title = titleElem.text().trim();
          
          // Extract link
          const linkElem = titleElem.find('a[href]').first() || article.find('a[href]').first();
          if (!linkElem.length) continue;
          
          let link = linkElem.attr('href');
          if (!link?.startsWith('http')) {
            link = `https://www.nintendolife.com${link}`;
          }
          
          if (!link) continue;
          
          // Extract image
          const imgElem = article.find('img[src], img[data-src]').first();
          const imageUrl = imgElem.attr('src') || imgElem.attr('data-src');
          
          // Extract full content
          console.log(`Extraindo conteúdo completo de: ${title.substring(0, 50)}...`);
          const articleHtml = await this.fetchUrl(link);
          const fullContent = this.extractFullArticle(articleHtml);
          
          if (fullContent && fullContent.length > 50) {
            newsList.push({
              title,
              content: fullContent,
              source: 'Nintendo Life',
              url: link,
              imageUrl,
              publishedDate: new Date(),
              needsTranslation: true
            });
          }
          
        } catch (error) {
          console.error(`Erro ao processar artigo do Nintendo Life:`, error);
          continue;
        }
      }
      
      return newsList;
    } catch (error) {
      console.error(`Erro ao fazer scraping do Nintendo Life:`, error);
      return [];
    }
  }

  async scrapeAll(minNews = 5): Promise<NewsItem[]> {
    console.log("🔍 Buscando notícias do Coelho News (coelhonews.doubledventure.com)...");
    const coelhoNews = await this.scrapeCoelhoNews();
    
    // Ordenar por tamanho de conteúdo (mais conteúdo = maior prioridade)
    coelhoNews.sort((a, b) => b.content.length - a.content.length);
    
    console.log(`✅ Encontradas ${coelhoNews.length} notícias do Coelho News`);
    console.log(`📊 Tamanhos de conteúdo: ${coelhoNews.slice(0, 5).map(n => n.content.length)}`);
    
    return coelhoNews;
  }

  async saveNewsToDatabase(newsItems: NewsItem[]) {
    const savedNews = [];
    let skippedCount = 0;
    
    for (const item of newsItems) {
      try {
        // Check if news already exists by URL or by title (para maior segurança)
        const existingNewsByUrl = await db.news.findUnique({
          where: { url: item.url }
        });
        
        const existingNewsByTitle = await db.news.findFirst({
          where: { 
            title: item.title,
            source: item.source
          }
        });
        
        if (!existingNewsByUrl && !existingNewsByTitle) {
          const saved = await db.news.create({
            data: {
              title: item.title,
              content: item.content,
              source: item.source,
              url: item.url,
              imageUrl: item.imageUrl || null,
              publishedDate: item.publishedDate
            }
          });
          savedNews.push(saved);
          console.log(`💾 Notícia salva: ${item.title.substring(0, 50)}...`);
        } else {
          skippedCount++;
          if (existingNewsByUrl) {
            console.log(`⚠️  Notícia já existe (URL): ${item.title.substring(0, 50)}...`);
          } else {
            console.log(`⚠️  Notícia já existe (Título): ${item.title.substring(0, 50)}...`);
          }
        }
      } catch (error) {
        console.error(`Erro ao salvar notícia:`, error);
      }
    }
    
    console.log(`📊 Resumo do salvamento: ${savedNews.length} salvas, ${skippedCount} duplicadas ignoradas`);
    return savedNews;
  }
}