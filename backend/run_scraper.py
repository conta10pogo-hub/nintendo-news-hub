import requests
import os

API_URL = os.environ.get("API_URL", "http://localhost:5000/api/news/scrape")

def run_scrape():
    try:
        print(f"Iniciando scraping de notícias... Chamando {API_URL}")
        response = requests.post(API_URL)
        response.raise_for_status()  # Levanta um erro para códigos de status HTTP ruins (4xx ou 5xx)
        data = response.json()
        print(f"Scraping concluído: {data.get("saved")} notícias salvas, {data.get("skipped")} ignoradas.")
    except requests.exceptions.RequestException as e:
        print(f"Erro ao conectar ou fazer requisição à API: {e}")
    except Exception as e:
        print(f"Ocorreu um erro inesperado: {e}")

if __name__ == "__main__":
    run_scrape()
