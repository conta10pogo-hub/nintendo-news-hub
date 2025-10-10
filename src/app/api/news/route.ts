import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { NewsScraper } from '@/lib/news-scraper';
import { Translator } from '@/lib/translator';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    const news = await db.news.findMany({
      orderBy: [
        { publishedDate: 'desc' },
        { createdAt: 'desc' }
      ],
      skip: offset,
      take: limit,
      include: {
        summaries: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    const total = await db.news.count();

    return NextResponse.json({
      news,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching news:', error);
    return NextResponse.json(
      { error: 'Failed to fetch news' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json();

    if (action === 'scrape') {
      const scraper = new NewsScraper();
      const translator = new Translator();
      
      console.log('🚀 Iniciando processo de scraping...');
      
      // Scrape news from all sources
      const scrapedNews = await scraper.scrapeAll(5);
      
      if (scrapedNews.length === 0) {
        return NextResponse.json({
          message: 'Nenhuma notícia encontrada',
          scrapedCount: 0,
          savedCount: 0
        });
      }
      
      console.log(`📰 ${scrapedNews.length} notícias encontradas, iniciando tradução...`);
      
      // Translate news that need translation
      const translatedNews = [];
      for (const newsItem of scrapedNews) {
        if (newsItem.needsTranslation) {
          const translated = await translator.translateNews(newsItem);
          translatedNews.push(translated);
        } else {
          translatedNews.push(newsItem);
        }
      }
      
      console.log('🔄 Tradução concluída, salvando no banco de dados...');
      
      // Save news to database
      const savedNews = await scraper.saveNewsToDatabase(translatedNews);
      
      return NextResponse.json({
        message: 'Scraping concluído com sucesso',
        scrapedCount: scrapedNews.length,
        savedCount: savedNews.length,
        news: savedNews
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error in news POST:', error);
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}