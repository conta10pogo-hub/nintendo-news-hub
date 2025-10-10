import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { ScrollArea } from '@/components/ui/scroll-area.jsx'
import { Loader2, RefreshCw, Newspaper, Instagram, Trash2, Edit, Sparkles, ExternalLink } from 'lucide-react'
import './App.css'

function App() {
  const [news, setNews] = useState([])
  const [summaries, setSummaries] = useState([])
  const [loading, setLoading] = useState(false)
  const [scraping, setScraping] = useState(false)
  const [selectedNews, setSelectedNews] = useState(null)
  const [editingSummary, setEditingSummary] = useState(null)
  const [summaryContent, setSummaryContent] = useState('')
  const [generatingSummary, setGeneratingSummary] = useState(false)

  const API_BASE = '/api'

  useEffect(() => {
    fetchNews()
    fetchSummaries()
  }, [])

  const fetchNews = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/news?per_page=50`)
      const data = await response.json()
      setNews(data.news || [])
    } catch (error) {
      console.error('Erro ao buscar notícias:', error)
    }
    setLoading(false)
  }

  const fetchSummaries = async () => {
    try {
      const response = await fetch(`${API_BASE}/summaries`)
      const data = await response.json()
      setSummaries(data || [])
    } catch (error) {
      console.error('Erro ao buscar resumos:', error)
    }
  }

  const handleScrape = async () => {
    setScraping(true)
    try {
      const response = await fetch(`${API_BASE}/news/scrape`, {
        method: 'POST'
      })
      const data = await response.json()
      alert(`Scraping concluído! ${data.saved} notícias salvas, ${data.skipped} ignoradas.`)
      fetchNews()
    } catch (error) {
      console.error('Erro ao fazer scraping:', error)
      alert('Erro ao buscar notícias')
    }
    setScraping(false)
  }

  const handleGenerateSummary = async (newsId) => {
    setGeneratingSummary(true)
    try {
      const response = await fetch(`${API_BASE}/news/${newsId}/summary`, {
        method: 'POST'
      })
      const data = await response.json()
      alert('Resumo gerado com sucesso!')
      fetchSummaries()
      fetchNews()
    } catch (error) {
      console.error('Erro ao gerar resumo:', error)
      alert('Erro ao gerar resumo')
    }
    setGeneratingSummary(false)
  }

  const handleUpdateSummary = async (summaryId) => {
    try {
      const response = await fetch(`${API_BASE}/summaries/${summaryId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: summaryContent
        })
      })
      await response.json()
      alert('Resumo atualizado com sucesso!')
      setEditingSummary(null)
      fetchSummaries()
      fetchNews()
    } catch (error) {
      console.error('Erro ao atualizar resumo:', error)
      alert('Erro ao atualizar resumo')
    }
  }

  const handleDeleteSummary = async (summaryId) => {
    if (!confirm('Tem certeza que deseja excluir este resumo?')) return
    
    try {
      await fetch(`${API_BASE}/summaries/${summaryId}`, {
        method: 'DELETE'
      })
      alert('Resumo excluído com sucesso!')
      fetchSummaries()
      fetchNews()
    } catch (error) {
      console.error('Erro ao excluir resumo:', error)
      alert('Erro ao excluir resumo')
    }
  }

  const handleDeleteNews = async (newsId) => {
    if (!confirm('Tem certeza que deseja excluir esta notícia?')) return
    
    try {
      await fetch(`${API_BASE}/news/${newsId}`, {
        method: 'DELETE'
      })
      alert('Notícia excluída com sucesso!')
      fetchNews()
    } catch (error) {
      console.error('Erro ao excluir notícia:', error)
      alert('Erro ao excluir notícia')
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Data desconhecida'
    const date = new Date(dateString)
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getSourceColor = (source) => {
    const colors = {
      'Coelho News': 'bg-red-500',
      'My Nintendo News': 'bg-blue-500',
      'Nintendo Life': 'bg-green-500'
    }
    return colors[source] || 'bg-gray-500'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-red-600 to-blue-600 bg-clip-text text-transparent">
            Nintendo News Hub
          </h1>
          <p className="text-muted-foreground text-lg">
            Agregador de notícias da Nintendo com resumos para Instagram
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-center gap-4 mb-8">
          <Button 
            onClick={handleScrape} 
            disabled={scraping}
            size="lg"
            className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
          >
            {scraping ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Buscando notícias...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-5 w-5" />
                Buscar Notícias
              </>
            )}
          </Button>
          <Button 
            onClick={fetchNews} 
            variant="outline"
            size="lg"
          >
            <RefreshCw className="mr-2 h-5 w-5" />
            Atualizar Lista
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="news" className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="news" className="text-base">
              <Newspaper className="mr-2 h-4 w-4" />
              Notícias
            </TabsTrigger>
            <TabsTrigger value="summaries" className="text-base">
              <Instagram className="mr-2 h-4 w-4" />
              Resumos
            </TabsTrigger>
          </TabsList>

          {/* News Tab */}
          <TabsContent value="news">
            {loading ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
              </div>
            ) : news.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <Newspaper className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                  <p className="text-xl text-muted-foreground">
                    Nenhuma notícia encontrada. Clique em "Buscar Notícias" para começar.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {news.map((item) => (
                  <Card key={item.id} className="flex flex-col hover:shadow-lg transition-shadow">
                    {item.image_url && (
                      <div className="w-full h-48 overflow-hidden rounded-t-lg">
                        <img 
                          src={item.image_url} 
                          alt={item.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform"
                        />
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <Badge className={`${getSourceColor(item.source)} text-white`}>
                          {item.source}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(item.created_at)}
                        </span>
                      </div>
                      <CardTitle className="text-lg line-clamp-2">{item.title}</CardTitle>
                      {item.content && (
                        <CardDescription className="line-clamp-3">
                          {item.content}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardFooter className="mt-auto flex gap-2 flex-wrap">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => window.open(item.url, '_blank')}
                      >
                        <ExternalLink className="mr-1 h-3 w-3" />
                        Ver Original
                      </Button>
                      <Button 
                        size="sm"
                        onClick={() => handleGenerateSummary(item.id)}
                        disabled={generatingSummary || (item.summaries && item.summaries.length > 0)}
                        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                      >
                        {item.summaries && item.summaries.length > 0 ? (
                          <>
                            <Instagram className="mr-1 h-3 w-3" />
                            Resumo Criado
                          </>
                        ) : (
                          <>
                            <Sparkles className="mr-1 h-3 w-3" />
                            Gerar Resumo
                          </>
                        )}
                      </Button>
                      <Button 
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteNews(item.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Summaries Tab */}
          <TabsContent value="summaries">
            {summaries.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <Instagram className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                  <p className="text-xl text-muted-foreground">
                    Nenhum resumo criado ainda. Gere resumos a partir das notícias.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {summaries.map((summary) => {
                  const relatedNews = news.find(n => n.id === summary.news_id)
                  return (
                    <Card key={summary.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <Badge variant="outline">
                            {relatedNews?.source || 'Fonte desconhecida'}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(summary.created_at)}
                          </span>
                        </div>
                        <CardTitle className="text-lg">
                          {relatedNews?.title || 'Notícia não encontrada'}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ScrollArea className="h-48 w-full rounded-md border p-4">
                          <p className="whitespace-pre-wrap text-sm">{summary.content}</p>
                          {summary.hashtags && (
                            <div className="mt-4 pt-4 border-t">
                              <p className="text-sm text-blue-600 font-medium">{summary.hashtags}</p>
                            </div>
                          )}
                        </ScrollArea>
                      </CardContent>
                      <CardFooter className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingSummary(summary)
                                setSummaryContent(summary.content)
                              }}
                            >
                              <Edit className="mr-1 h-3 w-3" />
                              Editar
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Editar Resumo</DialogTitle>
                              <DialogDescription>
                                Edite o conteúdo do resumo para Instagram
                              </DialogDescription>
                            </DialogHeader>
                            <Textarea 
                              value={summaryContent}
                              onChange={(e) => setSummaryContent(e.target.value)}
                              className="min-h-[300px]"
                            />
                            <DialogFooter>
                              <Button 
                                onClick={() => handleUpdateSummary(summary.id)}
                              >
                                Salvar Alterações
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        <Button 
                          size="sm"
                          onClick={() => handleGenerateSummary(summary.news_id)}
                          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                        >
                          <Sparkles className="mr-1 h-3 w-3" />
                          Regenerar
                        </Button>
                        <Button 
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteSummary(summary.id)}
                        >
                          <Trash2 className="mr-1 h-3 w-3" />
                          Excluir
                        </Button>
                      </CardFooter>
                    </Card>
                  )
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default App
