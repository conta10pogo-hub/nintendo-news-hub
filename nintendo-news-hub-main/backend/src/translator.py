import os
from openai import OpenAI

class Translator:
    """Classe para traduzir notícias usando OpenAI API"""
    
    def __init__(self):
        self.client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))
        self.model = "gpt-4.1-mini"
    
    def translate_to_portuguese(self, text):
        """Traduz texto do inglês para português brasileiro"""
        if not text or text.strip() == ":":
            return text
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "Você é um tradutor especializado em traduzir notícias de games e Nintendo do inglês para português brasileiro. Mantenha o tom jornalístico e use termos apropriados da cultura gamer brasileira."
                    },
                    {
                        "role": "user",
                        "content": f"Traduza o seguinte texto para português brasileiro:\n\n{text}"
                    }
                ],
                temperature=0.3,
                max_tokens=1000
            )
            
            translated_text = response.choices[0].message.content.strip()
            return translated_text
        except Exception as e:
            print(f"Erro ao traduzir texto: {e}")
            return text
    
    def translate_news(self, news_item):
        """Traduz título e conteúdo de uma notícia"""
        if not news_item.get("needs_translation", False):
            return news_item
        
        print(f"Traduzindo: {news_item['title'][:50]}...")
        
        # Traduzir título
        news_item["title"] = self.translate_to_portuguese(news_item["title"])
        
        # Traduzir conteúdo se existir
        if news_item.get("content"):
            news_item["content"] = self.translate_to_portuguese(news_item["content"])
        
        return news_item
    
    def generate_instagram_summary(self, news_title, news_content):
        """Gera um resumo otimizado para Instagram com base no conteúdo completo"""
        try:
            # Limitar o conteúdo para não exceder o limite de tokens
            max_content_length = 4000
            truncated_content = news_content[:max_content_length] if len(news_content) > max_content_length else news_content
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "Você é um especialista em criar conteúdo altamente informativo, detalhado e denso para redes sociais, especialmente Instagram, focado em notícias de games e Nintendo. IMPORTANTE: Você SEMPRE formata seus resumos em múltiplos parágrafos separados por linhas em branco para facilitar a leitura. Você prioriza a profundidade e a riqueza de informações sobre a brevidade superficial, garantindo que o resumo seja quase uma versão condensada da notícia completa. SEMPRE complete seus resumos sem usar '...' ou indicar que há mais conteúdo. Ao final do resumo, inclua **exatamente 10 hashtags** altamente relevantes e otimizadas para rankeamento, separadas por espaços e cada uma começando com #. As hashtags devem ser uma mistura de termos específicos da notícia e termos gerais de Nintendo/gaming, em português e inglês. As hashtags devem vir logo após o último parágrafo do resumo, separadas por uma linha em branco e o delimitador ---HASHTAGS---"
                    },
                    {
                        "role": "user",
                        "content": f"""Crie um resumo detalhado, aprofundado e denso para Instagram sobre esta notícia da Nintendo:\n\nTítulo: {news_title}\n\nConteúdo completo:\n{truncated_content}\n\nFORMATO OBRIGATÓRIO:\n1. Comece com um emoji relevante e o título da notícia.\n2. Divida o conteúdo em 3-5 parágrafos curtos, cada um com 2-4 frases. Os parágrafos devem ser separados por **duas linhas em branco**.\n3. Ao final do resumo, inclua o delimitador ---HASHTAGS--- em uma nova linha, seguido por **exatamente 10 hashtags** relevantes, separadas por espaços.\n\nCONTEÚDO:\n- O resumo deve ter entre 400-600 palavras para ser o mais denso e completo possível.\n- Inclua TODOS os principais detalhes, fatos cruciais e informações relevantes da notícia.\n- Seja ALTAMENTE informativo, capturando a essência completa e a profundidade da notícia.\n- Use emojis relevantes de forma moderada (2-3 no máximo) para tornar o texto envolvente.\n- Destaque datas, nomes de jogos, personagens, números, declarações e informações específicas.\n- Mantenha um tom profissional, mas cativante e fácil de ler.\n- NÃO seja um mero teaser; o objetivo é fornecer um resumo que quase substitua a leitura da notícia completa.\n- NUNCA termine com \"...\" ou indique que há mais conteúdo - o resumo deve ser completo e conclusivo.\n\nEXEMPLO DE FORMATO:\n🎮 [Título da Notícia]\n\n[Parágrafo 1: Introdução e contexto principal. Duas a quatro frases.]\n\n[Parágrafo 2: Detalhes específicos e informações importantes. Duas a quatro frases.]\n\n[Parágrafo 3: Mais detalhes, datas, números, declarações. Duas a quatro frases.]\n\n[Parágrafo 4: Conclusão ou informações adicionais. Duas a quatro frases.]\n\n---HASHTAGS---\n#HashtagEspecífica1 #HashtagEspecífica2 #Nintendo #Switch #NintendoSwitch #Gaming #Gamer #VideoGames #JogosNintendo #NintendoBrasil"""
                    }
                ],
                temperature=0.7,
                max_tokens=2000
            )
            summary_and_hashtags = response.choices[0].message.content.strip()
            print(f"[DEBUG] Resumo e hashtags gerados: {len(summary_and_hashtags)} caracteres")
            return summary_and_hashtags
        except Exception as e:
            print(f"Erro ao gerar resumo para Instagram: {e}")
            # Fallback com mais conteúdo e hashtags genéricas
            preview = news_content[:1500] if len(news_content) > 1500 else news_content
            return f"🎮 {news_title}\n\n{preview}\n\n---HASHTAGS---\n#Nintendo #Switch #Gaming #GameNews #NintendoNews #VideoGames #JogosNintendo #Gamer #NintendoBrasil #SwitchGames"
