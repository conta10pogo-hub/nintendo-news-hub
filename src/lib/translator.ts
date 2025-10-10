import ZAI from 'z-ai-web-dev-sdk';

export class Translator {
  private zai: any;

  constructor() {
    // Initialize will be called when needed
  }

  private async initialize() {
    if (!this.zai) {
      this.zai = await ZAI.create();
    }
  }

  async translateToPortuguese(text: string): Promise<string> {
    if (!text || text.trim() === "") {
      return text;
    }

    await this.initialize();

    try {
      const completion = await this.zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Você é um tradutor especializado em traduzir notícias de games e Nintendo do inglês para português brasileiro. Mantenha o tom jornalístico e use termos apropriados da cultura gamer brasileira.'
          },
          {
            role: 'user',
            content: `Traduza o seguinte texto para português brasileiro:\n\n${text}`
          }
        ],
        temperature: 0.3,
        max_tokens: 1000
      });

      const translatedText = completion.choices[0]?.message?.content?.trim() || text;
      return translatedText;
    } catch (error) {
      console.error('Erro ao traduzir texto:', error);
      return text;
    }
  }

  async translateNews(newsItem: any): Promise<any> {
    if (!newsItem.needs_translation) {
      return newsItem;
    }

    console.log(`Traduzindo: ${newsItem.title.substring(0, 50)}...`);

    // Translate title
    newsItem.title = await this.translateToPortuguese(newsItem.title);

    // Translate content if it exists
    if (newsItem.content) {
      newsItem.content = await this.translateToPortuguese(newsItem.content);
    }

    return newsItem;
  }

  async generateInstagramSummary(newsTitle: string, newsContent: string): Promise<{ content: string; hashtags: string }> {
    await this.initialize();

    try {
      // Limit content to avoid exceeding token limits
      const maxContentLength = 4000;
      const truncatedContent = newsContent.length > maxContentLength 
        ? newsContent.substring(0, maxContentLength) 
        : newsContent;

      const completion = await this.zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Você é um especialista em criar conteúdo conciso e impactante para redes sociais, especialmente Instagram, focado em notícias de games e Nintendo. IMPORTANTE: Você SEMPRE formata seus resumos em múltiplos parágrafos separados por linhas em branco para facilitar a leitura. Você prioriza a concisão e o impacto sobre a extensão, garantindo que o resumo seja enxuto mas informativo. SEMPRE complete seus resumos sem usar "..." ou indicar que há mais conteúdo. Ao final do resumo, inclua **exatamente 10 hashtags** altamente relevantes e otimizadas para rankeamento, separadas por espaços e cada uma começando com #. As hashtags devem ser uma mistura de termos específicos da notícia e termos gerais de Nintendo/gaming, em português e inglês. As hashtags devem vir logo após o último parágrafo do resumo, separadas por uma linha em branco e o delimitador ---HASHTAGS---'
          },
          {
            role: 'user',
            content: `Crie um resumo CONCISO e IMPACTANTE para Instagram sobre esta notícia da Nintendo:\n\nTítulo: ${newsTitle}\n\nConteúdo completo:\n${truncatedContent}\n\nFORMATO OBRIGATÓRIO:\n1. Comece com um emoji relevante e o título da notícia.\n2. Divida o conteúdo em 2-3 parágrafos curtos e diretos. Os parágrafos devem ser separados por **duas linhas em branco**.\n3. Ao final do resumo, inclua o delimitador ---HASHTAGS--- em uma nova linha, seguido por **exatamente 10 hashtags** relevantes, separadas por espaços.\n\nCONTEÚDO:\n- LIMITE MÁXIMO: 1800 caracteres (contando tudo, exceto hashtags).\n- Seja CONCISO e DIRETO, focando apenas nas informações mais importantes.\n- Destaque apenas os pontos cruciais: lançamentos, datas, nomes de jogos, preços, novidades principais.\n- Use no máximo 2 emojis relevantes para tornar o texto envolvente.\n- Mantenha um tom profissional, mas cativante e fácil de ler.\n- Vá direto ao ponto, sem rodeios ou informações secundárias.\n- NUNCA termine com "..." ou indique que há mais conteúdo - o resumo deve ser completo.\n\nEXEMPLO DE FORMATO:\n🎮 [Título da Notícia]\n\n[Parágrafo 1: Informação principal e mais importante. Frases diretas.]\n\n[Parágrafo 2: Detalhes adicionais relevantes. Frases curtas e objetivas.]\n\n---HASHTAGS---\n#HashtagEspecífica1 #HashtagEspecífica2 #Nintendo #Switch #NintendoSwitch #Gaming #Gamer #VideoGames #JogosNintendo #NintendoBrasil`
          }
        ],
        temperature: 0.7,
        max_tokens: 1500
      });

      let summaryAndHashtags = completion.choices[0]?.message?.content?.trim() || '';
      console.log(`[DEBUG] Resumo e hashtags gerados: ${summaryAndHashtags.length} caracteres`);
      
      // Parse the response to separate content and hashtags
      const delimiterIndex = summaryAndHashtags.indexOf('---HASHTAGS---');
      let content = summaryAndHashtags;
      let hashtags = '';

      if (delimiterIndex !== -1) {
        content = summaryAndHashtags.substring(0, delimiterIndex).trim();
        hashtags = summaryAndHashtags.substring(delimiterIndex + 14).trim();
      }

      // Garantir que o conteúdo não exceda 1800 caracteres
      if (content.length > 1800) {
        console.log(`[WARNING] Conteúdo excede 1800 caracteres (${content.length}), truncando...`);
        content = content.substring(0, 1800);
        
        // Garantir que termina em um ponto ou espaço adequado
        const lastSpace = content.lastIndexOf(' ');
        const lastPeriod = content.lastIndexOf('.');
        
        if (lastPeriod > 1700 && lastPeriod < content.length) {
          content = content.substring(0, lastPeriod + 1);
        } else if (lastSpace > 1700 && lastSpace < content.length) {
          content = content.substring(0, lastSpace) + '...';
        }
      }

      console.log(`[DEBUG] Conteúdo final: ${content.length} caracteres`);
      return { content, hashtags };
    } catch (error) {
      console.error('Erro ao gerar resumo para Instagram:', error);
      
      // Fallback with content and generic hashtags
      const preview = newsContent.length > 1000 
        ? newsContent.substring(0, 1000) 
        : newsContent;
      
      let fallbackContent = `🎮 ${newsTitle}\n\n${preview}`;
      
      // Garantir que o fallback não exceda 1800 caracteres
      if (fallbackContent.length > 1800) {
        fallbackContent = fallbackContent.substring(0, 1800);
      }
      
      return {
        content: fallbackContent,
        hashtags: '#Nintendo #Switch #Gaming #GameNews #NintendoNews #VideoGames #JogosNintendo #Gamer #NintendoBrasil #SwitchGames'
      };
    }
  }
}