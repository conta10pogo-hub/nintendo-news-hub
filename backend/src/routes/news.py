from flask import Blueprint, jsonify, request
from src.models.news import db, News, Summary
from src.scraper_improved import ImprovedNewsScraper
from src.translator import Translator
from datetime import datetime

news_bp = Blueprint('news', __name__)

@news_bp.route('/news', methods=['GET'])
def get_news():
    """Retorna todas as notícias"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        source = request.args.get('source', None)
        
        query = News.query
        
        if source:
            query = query.filter_by(source=source)
        
        query = query.order_by(News.created_at.desc())
        
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        return jsonify({
            'news': [news.to_dict() for news in pagination.items],
            'total': pagination.total,
            'pages': pagination.pages,
            'current_page': page
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@news_bp.route('/news/<int:news_id>', methods=['GET'])
def get_news_by_id(news_id):
    """Retorna uma notícia específica"""
    try:
        news = News.query.get_or_404(news_id)
        return jsonify(news.to_dict())
    except Exception as e:
        return jsonify({'error': str(e)}), 404


@news_bp.route('/news/<int:news_id>', methods=['DELETE'])
def delete_news(news_id):
    """Deleta uma notícia"""
    try:
        news = News.query.get_or_404(news_id)
        db.session.delete(news)
        db.session.commit()
        return jsonify({'message': 'Notícia deletada com sucesso'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@news_bp.route('/news/scrape', methods=['POST'])
def scrape_news():
    """Executa o scraping de notícias"""
    try:
        scraper = ImprovedNewsScraper()
        translator = Translator()
        
        # Buscar notícias
        news_list = scraper.scrape_all()
        
        saved_count = 0
        skipped_count = 0
        
        for news_item in news_list:
            # Verificar se a notícia já existe
            existing = News.query.filter_by(url=news_item['url']).first()
            if existing:
                skipped_count += 1
                continue
            
            # Traduzir se necessário
            if news_item.get('needs_translation'):
                news_item = translator.translate_news(news_item)
            
            # Salvar no banco
            news = News(
                title=news_item['title'],
                content=news_item.get('content', ''),
                source=news_item['source'],
                url=news_item['url'],
                image_url=news_item.get('image_url'),
                published_date=news_item.get('published_date', datetime.now())
            )
            
            db.session.add(news)
            saved_count += 1
        
        db.session.commit()
        
        return jsonify({
            'message': 'Scraping concluído',
            'saved': saved_count,
            'skipped': skipped_count,
            'total': len(news_list)
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@news_bp.route('/news/<int:news_id>/summary', methods=['POST'])
def create_summary(news_id):
    """Cria um resumo para Instagram de uma notícia"""
    try:
        news = News.query.get_or_404(news_id)
        translator = Translator()
        
        # Gerar resumo
        summary_content = translator.generate_instagram_summary(
            news.title,
            news.content or news.title
        )
        # Separar o conteúdo do resumo das hashtags
        summary_parts = summary_content.rsplit("---HASHTAGS---", 1)
        content_only = summary_parts[0].strip()
        hashtags_only = summary_parts[1].strip() if len(summary_parts) > 1 else ""

        # Salvar resumo
        summary = Summary(
            news_id=news_id,
            content=content_only,
            hashtags=hashtags_only,
            status='draft'
        )



        
        db.session.add(summary)
        db.session.commit()
        
        return jsonify(summary.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@news_bp.route('/summaries/<int:summary_id>', methods=['GET'])
def get_summary(summary_id):
    """Retorna um resumo específico"""
    try:
        summary = Summary.query.get_or_404(summary_id)
        return jsonify(summary.to_dict())
    except Exception as e:
        return jsonify({'error': str(e)}), 404


@news_bp.route('/summaries/<int:summary_id>', methods=['PUT'])
def update_summary(summary_id):
    """Atualiza um resumo"""
    try:
        summary = Summary.query.get_or_404(summary_id)
        data = request.json
        
        if 'content' in data:
            summary.content = data['content']
        
        if 'hashtags' in data:
            summary.hashtags = data['hashtags']
        
        if 'status' in data:
            summary.status = data['status']
        
        summary.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify(summary.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@news_bp.route('/summaries/<int:summary_id>', methods=['DELETE'])
def delete_summary(summary_id):
    """Deleta um resumo"""
    try:
        summary = Summary.query.get_or_404(summary_id)
        db.session.delete(summary)
        db.session.commit()
        return jsonify({'message': 'Resumo deletado com sucesso'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@news_bp.route('/summaries', methods=['GET'])
def get_all_summaries():
    """Retorna todos os resumos"""
    try:
        summaries = Summary.query.order_by(Summary.created_at.desc()).all()
        return jsonify([summary.to_dict() for summary in summaries])
    except Exception as e:
        return jsonify({'error': str(e)}), 500
