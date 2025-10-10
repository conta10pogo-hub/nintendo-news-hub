import requests
from bs4 import BeautifulSoup
from datetime import datetime
import re

class NewsScraper:
    """Classe para fazer scraping de notícias dos sites da Nintendo"""
    
    def __init__(self):
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
    
    def scrape_coelho_news(self):
        """Scrape notícias do Coelho News"""
        try:
            url = 'https://www.coelhonews.com/noticias'
            response = requests.get(url, headers=self.headers, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            news_list = []
            
            # Encontrar artigos de notícias
            articles = soup.find_all('article') or soup.find_all('div', class_=re.compile(r'(card|post|article|news)', re.I))
            
            for article in articles[:10]:  # Limitar a 10 notícias
                try:
                    # Extrair título
                    title_elem = article.find(['h1', 'h2', 'h3', 'h4'])
                    if not title_elem:
                        continue
                    
                    title = title_elem.get_text(strip=True)
                    
                    # Extrair link
                    link_elem = article.find('a', href=True)
                    if not link_elem:
                        continue
                    
                    link = link_elem['href']
                    if not link.startswith('http'):
                        link = f"https://www.coelhonews.com{link}"
                    
                    # Extrair imagem
                    img_elem = article.find('img')
                    image_url = img_elem['src'] if img_elem and img_elem.get('src') else None
                    if image_url and not image_url.startswith('http'):
                        image_url = f"https://www.coelhonews.com{image_url}"
                    
                    # Extrair conteúdo/resumo
                    content = ''
                    content_elem = article.find(['p', 'div'], class_=re.compile(r'(excerpt|summary|description)', re.I))
                    if content_elem:
                        content = content_elem.get_text(strip=True)
                    
                    news_list.append({
                        'title': title,
                        'content': content,
                        'source': 'Coelho News',
                        'url': link,
                        'image_url': image_url,
                        'published_date': datetime.now(),
                        'needs_translation': False
                    })
                except Exception as e:
                    print(f"Erro ao processar artigo do Coelho News: {e}")
                    continue
            
            return news_list
        except Exception as e:
            print(f"Erro ao fazer scraping do Coelho News: {e}")
            return []
    
    def scrape_my_nintendo_news(self):
        """Scrape notícias do My Nintendo News"""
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
                    
                    # Extrair conteúdo
                    content = ''
                    content_elem = article.find('p')
                    if content_elem:
                        content = content_elem.get_text(strip=True)
                    
                    news_list.append({
                        'title': title,
                        'content': content,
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
        """Scrape notícias do Nintendo Life"""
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
                    
                    # Extrair conteúdo
                    content = ''
                    content_elem = article.find('p')
                    if content_elem:
                        content = content_elem.get_text(strip=True)
                    
                    news_list.append({
                        'title': title,
                        'content': content,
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
    
    def scrape_all(self):
        """Scrape notícias de todos os sites"""
        all_news = []
        
        print("Buscando notícias do Coelho News...")
        all_news.extend(self.scrape_coelho_news())
        
        print("Buscando notícias do My Nintendo News...")
        all_news.extend(self.scrape_my_nintendo_news())
        
        print("Buscando notícias do Nintendo Life...")
        all_news.extend(self.scrape_nintendo_life())
        
        print(f"Total de notícias encontradas: {len(all_news)}")
        return all_news
