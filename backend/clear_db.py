from src.models.news import db, News, Summary
from src.main import app

with app.app_context():
    Summary.query.delete()
    News.query.delete()
    db.session.commit()
    print('Banco de dados limpo com sucesso!')
