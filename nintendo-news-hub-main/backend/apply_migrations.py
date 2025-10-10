import os
from src.main import app, db

# Caminho para o arquivo do banco de dados
db_path = os.path.join(os.path.dirname(__file__), 'src', 'database', 'app.db')

# Verificar se o arquivo do banco de dados existe e removê-lo
if os.path.exists(db_path):
    os.remove(db_path)
    print(f"Banco de dados existente removido: {db_path}")

# Criar o diretório do banco de dados se não existir
os.makedirs(os.path.dirname(db_path), exist_ok=True)

with app.app_context():
    db.create_all()
    print("Tabelas do banco de dados recriadas com sucesso!")

