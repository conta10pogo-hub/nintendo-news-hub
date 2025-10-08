import requests
from bs4 import BeautifulSoup
from datetime import datetime
import re
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import chromedriver_autoinstaller
import time

class ImprovedNewsScraper:
    """Classe aprimorada para fazer scraping de notícias dos sites da Nintendo com conteúdo completo"""
    
    def __init__(self):
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        self.driver = None
    
    def extract_full_article(self, url):
        """Extrai o conteúdo completo de um artigo a partir de sua URL"""
        try:
            response = requests.get(url, headers=self.headers, timeout=15)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Remover elementos indesejados
            for element in soup.find_all(['script', 'style', 'nav', 'footer', 'header', 'aside', 'iframe']):
                element.decompose()
            
            # Tentar encontrar o conteúdo principal do artigo
            article_content = (
                soup.find('article') or
                soup.find('div', class_=re.compile(r'(post-content|article-content|entry-content|content|post-body|article-body)', re.I)) or
                soup.find('div', id=re.compile(r'(content|article|post)', re.I))
            )
            
            if not article_content:
                # Fallback: pegar todos os parágrafos
                article_content = soup.find('body')
            
            if article_content:
                # Extrair todos os parágrafos
                paragraphs = article_content.find_all('p')
                full_text = '\n\n'.join([p.get_text(strip=True) for p in paragraphs if p.get_text(strip=True)])
                
                # Limpar texto
                full_text = re.sub(r'\s+', ' ', full_text)
                full_text = re.sub(r'\n\s*\n', '\n\n', full_text)
                
                return full_text.strip()
            
            return ""
        except Exception as e:
            print(f"Erro ao extrair conteúdo completo de {url}: {e}")
            return ""
    
    def _init_selenium_driver(self):
        """Inicializa o driver do Selenium com Chrome headless"""
        if self.driver is None:
            try:
                # Instalar automaticamente o chromedriver compatível
                chromedriver_autoinstaller.install()
                
                chrome_options = Options()
                chrome_options.add_argument('--headless')
                chrome_options.add_argument('--no-sandbox')
                chrome_options.add_argument('--disable-dev-shm-usage')
                chrome_options.add_argument('--disable-gpu')
                chrome_options.add_argument('--window-size=1920,1080')
                chrome_options.add_argument(f'user-agent={self.headers["User-Agent"]}')
                chrome_options.binary_location = '/usr/bin/chromium-browser'
                
                self.driver = webdriver.Chrome(options=chrome_options)
                print("✅ Driver Selenium inicializado com sucesso")
            except Exception as e:
                print(f"❌ Erro ao inicializar driver Selenium: {e}")
                self.driver = None
    
    def _close_selenium_driver(self):
        """Fecha o driver do Selenium"""
        if self.driver:
            try:
                self.driver.quit()
                self.driver = None
                print("✅ Driver Selenium fechado")
            except Exception as e:
                print(f"⚠️  Erro ao fechar driver Selenium: {e}")
    
    def scrape_coelho_news(self):
        """
        Scrape notícias do Coelho News com conteúdo completo usando Selenium.
        
        O site Coelho News usa carregamento dinâmico via JavaScript,
        então usamos Selenium para renderizar a página antes de extrair as notícias.
        """
        try:
            print("🔍 PRIORIDADE 1: Buscando notícias do Coelho News (PT-BR) com Selenium...")
            
            # Inicializar Selenium
            self._init_selenium_driver()
            
            if not self.driver:
                print("❌ Não foi possível inicializar Selenium, pulando Coelho News")
                return []
            
            url = 'https://www.coelhonews.com/noticias'
            self.driver.get(url)
            
            # Aguardar o carregamento do conteúdo JavaScript
            print("⏳ Aguardando carregamento da página...")
            time.sleep(5)  # Aguardar 5 segundos para o JavaScript carregar
            
            # Tentar rolar a página para carregar mais conteúdo
            self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight/2);")
            time.sleep(2)
            
            # Obter o HTML renderizado
            page_source = self.driver.page_source
            
            news_list = []
            news_links = []
            
            # Buscar URLs diretamente no HTML bruto (o site codifica URLs em JSON)
            # Padrão: https://coelhonews.doubledventure.com/YYYY/MM/DD/titulo-da-noticia/
            pattern = r'https://coelhonews\.doubledventure\.com/\d{4}/\d{2}/\d{2}/[a-z0-9\-]+/'
            found_urls = re.findall(pattern, page_source)
            
            # Remover duplicatas e limitar a 10 notícias
            news_links = list(set(found_urls))[:10]
            
            print(f"📰 Encontrados {len(news_links)} links de notícias no Coelho News")
            
            for link in news_links:
                try:
                    print(f"📄 Extraindo: {link[:70]}...")
                    
                    # Navegar para a página da notícia
                    self.driver.get(link)
                    time.sleep(3)  # Aguardar carregamento
                    
                    # Obter HTML renderizado
                    article_html = self.driver.page_source
                    article_soup = BeautifulSoup(article_html, 'html.parser')
                    
                    # Extrair título
                    title_elem = article_soup.find('h1')
                    if not title_elem:
                        print(f"⚠️  Título não encontrado, pulando...")
                        continue
                    
                    title = title_elem.get_text(strip=True)
                    title = title.replace(' - Coelho News', '').replace(' | Coelho News', '').strip()
                    
                    # Extrair conteúdo
                    # Remover elementos indesejados
                    for element in article_soup.find_all(['script', 'style', 'nav', 'footer', 'header', 'aside', 'iframe']):
                        element.decompose()
                    
                    # Buscar o conteúdo principal
                    article_content = (
                        article_soup.find('article') or
                        article_soup.find('div', class_=re.compile(r'(post-content|article-content|entry-content|content|post-body)', re.I))
                    )
                    
                    if article_content:
                        paragraphs = article_content.find_all('p')
                        full_content = '\n\n'.join([p.get_text(strip=True) for p in paragraphs if p.get_text(strip=True)])
                        full_content = re.sub(r'\s+', ' ', full_content)
                        full_content = re.sub(r'\n\s*\n', '\n\n', full_content).strip()
                    else:
                        full_content = ""
                    
                    # Extrair imagem
                    img_elem = article_soup.find('img', src=True)
                    image_url = img_elem['src'] if img_elem else None
                    
                    if full_content and len(full_content) > 200:
                        news_list.append({
                            'title': title,
                            'content': full_content,
                            'source': 'Coelho News',
                            'url': link,
                            'image_url': image_url,
                            'published_date': datetime.now(),
                            'needs_translation': False
                        })
                        print(f"✅ Notícia extraída: {title[:50]}... ({len(full_content)} chars)")
                    else:
                        print(f"⚠️  Conteúdo insuficiente ({len(full_content)} chars), pulando...")
                        
                except Exception as e:
                    print(f"❌ Erro ao processar notícia: {e}")
                    continue
            
            # Fechar o driver
            self._close_selenium_driver()
            
            print(f"✅ Coelho News: {len(news_list)} notícias extraídas com sucesso")
            return news_list
            
        except Exception as e:
            print(f"❌ Erro ao fazer scraping do Coelho News: {e}")
            self._close_selenium_driver()
            return []
    
    def scrape_my_nintendo_news(self):
        """Scrape notícias do My Nintendo News com conteúdo completo"""
        try:
            url = 'https://mynintendonews.com/'
            response = requests.get(url, headers=self.headers, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            news_list = []
            
            # Encontrar artigos de notícias
            articles = soup.find_all('article') or soup.find_all('div', class_=re.compile(r'(post|article)', re.I))
            
            for article in articles[:10]:  # Limitar a 10 notícias
                try:
                    # Extrair título
                    title_elem = article.find(['h1', 'h2', 'h3'])
                    if not title_elem:
                        continue
                    
                    title = title_elem.get_text(strip=True)
                    
                    # Extrair link
                    link_elem = title_elem.find('a', href=True) or article.find('a', href=True)
                    if not link_elem:
                        continue
                    
                    link = link_elem['href']
                    if not link.startswith('http'):
                        link = f"https://mynintendonews.com{link}"
                    
                    # Extrair imagem
                    img_elem = article.find('img')
                    image_url = img_elem['src'] if img_elem and img_elem.get('src') else None
                    
                    # Extrair conteúdo completo
                    print(f"Extraindo conteúdo completo de: {title[:50]}...")
                    full_content = self.extract_full_article(link)
                    
                    if full_content and len(full_content) > 50:
                        news_list.append({
                            'title': title,
                            'content': full_content,
                            'source': 'My Nintendo News',
                            'url': link,
                            'image_url': image_url,
                            'published_date': datetime.now(),
                            'needs_translation': True
                        })
                except Exception as e:
                    print(f"Erro ao processar artigo do My Nintendo News: {e}")
                    continue
            
            return news_list
        except Exception as e:
            print(f"Erro ao fazer scraping do My Nintendo News: {e}")
            return []
    
    def scrape_nintendo_life(self):
        """Scrape notícias do Nintendo Life com conteúdo completo"""
        try:
            url = 'https://www.nintendolife.com/news'
            response = requests.get(url, headers=self.headers, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            news_list = []
            
            # Encontrar artigos de notícias
            articles = soup.find_all('article') or soup.find_all('div', class_=re.compile(r'(article|post)', re.I))
            
            for article in articles[:10]:  # Limitar a 10 notícias
                try:
                    # Extrair título
                    title_elem = article.find(['h1', 'h2', 'h3'])
                    if not title_elem:
                        continue
                    
                    title = title_elem.get_text(strip=True)
                    
                    # Extrair link
                    link_elem = title_elem.find('a', href=True) or article.find('a', href=True)
                    if not link_elem:
                        continue
                    
                    link = link_elem['href']
                    if not link.startswith('http'):
                        link = f"https://www.nintendolife.com{link}"
                    
                    # Extrair imagem
                    img_elem = article.find('img')
                    image_url = img_elem.get('src') or img_elem.get('data-src') if img_elem else None
                    
                    # Extrair conteúdo completo
                    print(f"Extraindo conteúdo completo de: {title[:50]}...")
                    full_content = self.extract_full_article(link)
                    
                    if full_content and len(full_content) > 50:
                        news_list.append({
                            'title': title,
                            'content': full_content,
                            'source': 'Nintendo Life',
                            'url': link,
                            'image_url': image_url,
                            'published_date': datetime.now(),
                            'needs_translation': True
                        })
                except Exception as e:
                    print(f"Erro ao processar artigo do Nintendo Life: {e}")
                    continue
            
            return news_list
        except Exception as e:
            print(f"Erro ao fazer scraping do Nintendo Life: {e}")
            return []
    
    def scrape_all(self, min_news=5):
        """
        Scrape notícias de todos os sites com conteúdo completo, priorizando Coelho News.
        
        Estratégia:
        1. Buscar primeiro no Coelho News (prioridade alta - idioma PT-BR)
        2. Se não houver notícias suficientes, buscar em My Nintendo News
        3. Se ainda não houver notícias suficientes, buscar em Nintendo Life
        
        Args:
            min_news: Número mínimo de notícias desejadas (padrão: 5)
        """
        all_news = []
        
        # PRIORIDADE 1: Coelho News (idioma correto, sem necessidade de tradução)
        print("🔍 PRIORIDADE 1: Buscando notícias do Coelho News (PT-BR)...")
        coelho_news = self.scrape_coelho_news()
        
        # Ordenar por tamanho de conteúdo (mais conteúdo = maior prioridade)
        coelho_news.sort(key=lambda x: len(x.get('content', '')), reverse=True)
        all_news.extend(coelho_news)
        
        print(f"✅ Encontradas {len(coelho_news)} notícias do Coelho News")
        print(f"📊 Tamanhos de conteúdo: {[len(n.get('content', '')) for n in coelho_news[:5]]}")
        
        # Verificar se já temos notícias suficientes
        if len(all_news) >= min_news:
            print(f"✅ Notícias suficientes encontradas no Coelho News ({len(all_news)} notícias)")
            print(f"⏭️  Pulando busca em outros sites")
            return all_news
        
        # PRIORIDADE 2: My Nintendo News (requer tradução)
        print(f"\n🔍 PRIORIDADE 2: Buscando notícias adicionais do My Nintendo News...")
        my_nintendo_news = self.scrape_my_nintendo_news()
        my_nintendo_news.sort(key=lambda x: len(x.get('content', '')), reverse=True)
        all_news.extend(my_nintendo_news)
        
        print(f"✅ Encontradas {len(my_nintendo_news)} notícias do My Nintendo News")
        
        # Verificar novamente se já temos notícias suficientes
        if len(all_news) >= min_news:
            print(f"✅ Notícias suficientes encontradas ({len(all_news)} notícias)")
            print(f"⏭️  Pulando busca no Nintendo Life")
            return all_news
        
        # PRIORIDADE 3: Nintendo Life (requer tradução)
        print(f"\n🔍 PRIORIDADE 3: Buscando notícias adicionais do Nintendo Life...")
        nintendo_life_news = self.scrape_nintendo_life()
        nintendo_life_news.sort(key=lambda x: len(x.get('content', '')), reverse=True)
        all_news.extend(nintendo_life_news)
        
        print(f"✅ Encontradas {len(nintendo_life_news)} notícias do Nintendo Life")
        
        # Ordenar todas as notícias por prioridade:
        # 1. Coelho News (needs_translation=False) com mais conteúdo
        # 2. Outras fontes com mais conteúdo
        all_news.sort(key=lambda x: (
            not x.get('needs_translation', True),  # False vem primeiro (Coelho News)
            len(x.get('content', ''))  # Depois por tamanho de conteúdo
        ), reverse=True)
        
        print(f"\n📰 Total de notícias encontradas com conteúdo completo: {len(all_news)}")
        print(f"📊 Distribuição: Coelho News={len(coelho_news)}, My Nintendo={len(my_nintendo_news)}, Nintendo Life={len(nintendo_life_news)}")
        
        return all_news
