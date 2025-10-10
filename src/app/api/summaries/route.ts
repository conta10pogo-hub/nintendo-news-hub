import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Translator } from '@/lib/translator';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const newsId = searchParams.get('newsId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    const where = newsId ? { newsId } : {};

    const summaries = await db.summary.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
      include: {
        news: true
      }
    });

    const total = await db.summary.count({ where });

    return NextResponse.json({
      summaries,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching summaries:', error);
    return NextResponse.json(
      { error: 'Failed to fetch summaries' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { newsId, action, content } = await request.json();

    if (!newsId) {
      return NextResponse.json(
        { error: 'News ID is required' },
        { status: 400 }
      );
    }

    if (action === 'generate') {
      // Get the news item
      const news = await db.news.findUnique({
        where: { id: newsId }
      });

      if (!news) {
        return NextResponse.json(
          { error: 'News not found' },
          { status: 404 }
        );
      }

      // Generate Instagram summary
      const translator = new Translator();
      const { content: summaryContent, hashtags } = await translator.generateInstagramSummary(
        news.title,
        news.content || ''
      );

      // Save the summary
      const summary = await db.summary.create({
        data: {
          newsId,
          content: summaryContent,
          hashtags,
          status: 'draft'
        },
        include: {
          news: true
        }
      });

      return NextResponse.json({
        message: 'Summary generated successfully',
        summary
      });
    }

    if (action === 'create') {
      if (!content) {
        return NextResponse.json(
          { error: 'Content is required' },
          { status: 400 }
        );
      }

      // Extract hashtags from content if present
      let summaryContent = content;
      let hashtags = '';
      
      const delimiterIndex = content.indexOf('---HASHTAGS---');
      if (delimiterIndex !== -1) {
        summaryContent = content.substring(0, delimiterIndex).trim();
        hashtags = content.substring(delimiterIndex + 14).trim();
      }

      const summary = await db.summary.create({
        data: {
          newsId,
          content: summaryContent,
          hashtags,
          status: 'draft'
        },
        include: {
          news: true
        }
      });

      return NextResponse.json({
        message: 'Summary created successfully',
        summary
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error in summaries POST:', error);
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}