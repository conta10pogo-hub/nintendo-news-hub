import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const summary = await db.summary.findUnique({
      where: { id: params.id },
      include: {
        news: true
      }
    });

    if (!summary) {
      return NextResponse.json(
        { error: 'Summary not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ summary });
  } catch (error) {
    console.error('Error fetching summary:', error);
    return NextResponse.json(
      { error: 'Failed to fetch summary' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { content, hashtags, status } = await request.json();

    // Extract hashtags from content if present
    let summaryContent = content;
    let summaryHashtags = hashtags;
    
    if (content && !hashtags) {
      const delimiterIndex = content.indexOf('---HASHTAGS---');
      if (delimiterIndex !== -1) {
        summaryContent = content.substring(0, delimiterIndex).trim();
        summaryHashtags = content.substring(delimiterIndex + 14).trim();
      }
    }

    const summary = await db.summary.update({
      where: { id: params.id },
      data: {
        ...(summaryContent && { content: summaryContent }),
        ...(summaryHashtags !== undefined && { hashtags: summaryHashtags }),
        ...(status && { status })
      },
      include: {
        news: true
      }
    });

    return NextResponse.json({
      message: 'Summary updated successfully',
      summary
    });
  } catch (error) {
    console.error('Error updating summary:', error);
    return NextResponse.json(
      { error: 'Failed to update summary' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await db.summary.delete({
      where: { id: params.id }
    });

    return NextResponse.json({
      message: 'Summary deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting summary:', error);
    return NextResponse.json(
      { error: 'Failed to delete summary' },
      { status: 500 }
    );
  }
}