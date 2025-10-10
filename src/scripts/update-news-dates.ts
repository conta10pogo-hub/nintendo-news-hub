import { db } from '@/lib/db';

async function updateNewsDatesFromUrls() {
  try {
    console.log('🔄 Atualizando datas das notícias existentes...');
    
    // Buscar todas as notícias
    const allNews = await db.news.findMany();
    
    console.log(`📊 Encontradas ${allNews.length} notícias para atualizar`);
    
    let updatedCount = 0;
    let skippedCount = 0;
    
    for (const news of allNews) {
      try {
        // Extrair data da URL
        const urlDateMatch = news.url.match(/\/(\d{4})\/(\d{2})\/(\d{2})\//);
        
        if (urlDateMatch) {
          const [, year, month, day] = urlDateMatch;
          const newDate = new Date(`${year}-${month}-${day}T12:00:00.000Z`);
          
          // Verificar se a data precisa ser atualizada
          const currentPublishedDate = news.publishedDate;
          const needsUpdate = !currentPublishedDate || 
                             currentPublishedDate.getFullYear() !== parseInt(year) ||
                             currentPublishedDate.getMonth() !== parseInt(month) - 1 ||
                             currentPublishedDate.getDate() !== parseInt(day);
          
          if (needsUpdate) {
            await db.news.update({
              where: { id: news.id },
              data: { publishedDate: newDate }
            });
            
            console.log(`✅ Atualizado: ${news.title.substring(0, 50)}... -> ${year}-${month}-${day}`);
            updatedCount++;
          } else {
            console.log(`⏭️  Já atualizado: ${news.title.substring(0, 50)}...`);
            skippedCount++;
          }
        } else {
          console.log(`⚠️ URL sem padrão de data: ${news.url}`);
          skippedCount++;
        }
      } catch (error) {
        console.error(`❌ Erro ao atualizar notícia ${news.id}:`, error);
        skippedCount++;
      }
    }
    
    console.log(`📊 Resumo: ${updatedCount} atualizadas, ${skippedCount} puladas`);
    console.log('✅ Atualização concluída!');
    
  } catch (error) {
    console.error('❌ Erro ao atualizar datas das notícias:', error);
  }
}

// Executar a função
updateNewsDatesFromUrls()
  .then(() => {
    console.log('🎉 Script concluído!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Erro no script:', error);
    process.exit(1);
  });