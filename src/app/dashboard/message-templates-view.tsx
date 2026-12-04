'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  TEMPLATE_DEFINITIONS, 
  TemplateType, 
  TemplateDefinition,
  formatMessageTemplate 
} from '@/lib/message-templates'
import { 
  saveMessageTemplateAction, 
  resetMessageTemplateAction, 
  resetAllMessageTemplatesAction,
  updateSchoolSenderNameAction
} from './template-setting-actions'
import { toast } from 'sonner'
import { 
  MessageSquareCode, 
  RotateCcw, 
  Save, 
  CheckCircle2, 
  Sparkles, 
  Eye, 
  Info,
  Loader2,
  FileCheck,
  BookOpen,
  Settings2
} from 'lucide-react'

interface MessageTemplatesViewProps {
  initialTemplates: Record<TemplateType, string>
  schoolName: string
}

export function MessageTemplatesView({
  initialTemplates,
  schoolName
}: MessageTemplatesViewProps) {
  const [templates, setTemplates] = useState<Record<TemplateType, string>>(initialTemplates)
  const [senderNameInput, setSenderNameInput] = useState(schoolName)
  const [isSavingSender, setIsSavingSender] = useState(false)
  const [activeCategory, setActiveCategory] = useState<'All' | 'Test Results' | 'Copy Checking' | 'General'>('All')
  const [savingType, setSavingType] = useState<TemplateType | null>(null)
  const [resettingType, setResettingType] = useState<TemplateType | null>(null)
  const [isResettingAll, setIsResettingAll] = useState(false)
  const [previewTab, setPreviewTab] = useState<Record<TemplateType, boolean>>({
    TEST_ABSENT: false,
    TEST_HIGH: false,
    TEST_AVERAGE: false,
    TEST_LOW: false,
    COPY_COMPLETE: false,
    COPY_INCOMPLETE: false,
    COPY_ABSENT: false,
    COPY_NOT_BROUGHT: false,
    MESSAGE_FOOTER: false
  })

  const templateList = Object.values(TEMPLATE_DEFINITIONS)

  const filteredTemplates = templateList.filter(t => {
    if (activeCategory === 'All') return true
    return t.category === activeCategory
  })

  function handleContentChange(type: TemplateType, value: string) {
    setTemplates(prev => ({ ...prev, [type]: value }))
  }

  function insertVariable(type: TemplateType, varKey: string) {
    const placeholder = `{${varKey}}`
    const current = templates[type] || ''
    setTemplates(prev => ({
      ...prev,
      [type]: current + (current.endsWith(' ') || current.endsWith('\n') || current === '' ? '' : ' ') + placeholder
    }))
    toast.info(`Inserted ${placeholder}`)
  }

  async function handleSave(type: TemplateType) {
    const content = templates[type]
    if (!content || !content.trim()) {
      toast.error('Template message cannot be empty.')
      return
    }

    setSavingType(type)
    try {
      const res = await saveMessageTemplateAction(type, content)
      if (res.success) {
        toast.success(res.message)
      } else {
        toast.error(res.error)
      }
    } catch (e: any) {
      toast.error('Failed to save template.')
    } finally {
      setSavingType(null)
    }
  }

  async function handleReset(type: TemplateType) {
    const def = TEMPLATE_DEFINITIONS[type]
    if (!confirm(`Reset "${def.title}" to standard default wording?`)) return

    setResettingType(type)
    try {
      const res = await resetMessageTemplateAction(type)
      if (res.success) {
        setTemplates(prev => ({ ...prev, [type]: def.defaultContent }))
        toast.success(res.message)
      } else {
        toast.error(res.error)
      }
    } catch (e: any) {
      toast.error('Failed to reset template.')
    } finally {
      setResettingType(null)
    }
  }

  async function handleResetAll() {
    if (!confirm('Are you sure you want to reset ALL message templates across all categories back to system defaults?')) return

    setIsResettingAll(true)
    try {
      const res = await resetAllMessageTemplatesAction()
      if (res.success) {
        const defaults: Record<TemplateType, string> = {} as any
        for (const [key, val] of Object.entries(TEMPLATE_DEFINITIONS)) {
          defaults[key as TemplateType] = val.defaultContent
        }
        setTemplates(defaults)
        toast.success(res.message)
      } else {
        toast.error(res.error)
      }
    } catch (e: any) {
      toast.error('Failed to reset templates.')
    } finally {
      setIsResettingAll(false)
    }
  }

  function getSampleRendered(def: TemplateDefinition): string {
    const sampleVars: Record<string, string | number> = {
      schoolName: schoolName || 'The Knowledge Academy'
    }
    for (const v of def.variables) {
      sampleVars[v.key] = v.sample
    }

    const rendered = formatMessageTemplate(templates[def.type] || def.defaultContent, sampleVars)
    const footerContent = templates.MESSAGE_FOOTER || TEMPLATE_DEFINITIONS.MESSAGE_FOOTER.defaultContent
    const footer = def.type !== 'MESSAGE_FOOTER' && footerContent.trim()
      ? `\n\n${formatMessageTemplate(footerContent, sampleVars).trim()}`
      : ''

    return rendered + footer
  }

  const isCustomized = (type: TemplateType) => {
    return (templates[type] || '').trim() !== TEMPLATE_DEFINITIONS[type].defaultContent.trim()
  }

  return (
    <div className="w-full space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
      {/* Header Card */}
      <Card className="bg-card border-border shadow-xl backdrop-blur-xl relative overflow-hidden rounded-3xl">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
        <CardHeader className="pt-8 px-8 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-primary/10 rounded-xl border border-primary/20 text-primary">
                <MessageSquareCode className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-black tracking-tight text-foreground">
                  WhatsApp Message Templates
                </CardTitle>
                <CardDescription className="text-muted-foreground mt-1">
                  Customize the exact wording of WhatsApp notifications sent to parents for test marks and copy checks.
                </CardDescription>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={handleResetAll}
            disabled={isResettingAll}
            className="text-xs text-muted-foreground hover:text-destructive hover:border-destructive/40 border-border"
          >
            {isResettingAll ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5 mr-1.5" />}
            Reset All to Defaults
          </Button>
        </CardHeader>

        <CardContent className="px-8 pb-8 pt-2 space-y-4">
          {/* School Sender Name Setting */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 p-4 rounded-2xl border border-border bg-background/50">
            <div className="flex-1 space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-foreground block">
                WhatsApp Sender / Sign-off Name
              </label>
              <p className="text-xs text-muted-foreground">
                Used as <code className="px-1 py-0.5 rounded bg-muted">{'{schoolName}'}</code> in the message footer for all teachers in this school.
              </p>
              <input
                type="text"
                value={senderNameInput}
                onChange={(e) => setSenderNameInput(e.target.value)}
                placeholder="e.g. Principal / School Name"
                className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground mt-1"
              />
            </div>
            <Button
              type="button"
              size="sm"
              disabled={isSavingSender}
              onClick={async () => {
                setIsSavingSender(true)
                const res = await updateSchoolSenderNameAction(senderNameInput)
                if (res.success) toast.success(res.message)
                else toast.error(res.error)
                setIsSavingSender(false)
              }}
              className="h-9"
            >
              {isSavingSender ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
              Save Sender Name
            </Button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
            {(['All', 'Test Results', 'Copy Checking', 'General'] as const).map(cat => (
              <Button
                key={cat}
                size="sm"
                variant={activeCategory === cat ? 'default' : 'outline'}
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full text-xs font-semibold h-8 px-4 transition-all ${
                  activeCategory === cat
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-background/50 border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                {cat === 'Test Results' && <FileCheck className="w-3.5 h-3.5 mr-1.5" />}
                {cat === 'Copy Checking' && <BookOpen className="w-3.5 h-3.5 mr-1.5" />}
                {cat === 'General' && <Settings2 className="w-3.5 h-3.5 mr-1.5" />}
                {cat}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Templates List */}
      <div className="grid grid-cols-1 gap-6">
        {filteredTemplates.map(def => {
          const custom = isCustomized(def.type)
          const isSaving = savingType === def.type
          const isResetting = resettingType === def.type
          const showPreview = previewTab[def.type]

          return (
            <Card 
              key={def.type} 
              className={`bg-card/90 border transition-all duration-300 rounded-2xl overflow-hidden shadow-lg ${
                custom ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'
              }`}
            >
              <CardHeader className="p-6 pb-4 bg-muted/20 border-b border-border/60">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <CardTitle className="text-lg font-bold text-foreground">
                        {def.title}
                      </CardTitle>
                      {custom ? (
                        <Badge className="bg-primary/20 text-primary border border-primary/30 text-[10px] font-bold">
                          Customized
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground text-[10px]">
                          Default
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs text-muted-foreground">
                      {def.description}
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPreviewTab(prev => ({ ...prev, [def.type]: !prev[def.type] }))}
                      className="text-xs text-muted-foreground hover:text-foreground h-8"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1.5" />
                      {showPreview ? 'Hide Preview' : 'Show Live Preview'}
                    </Button>
                    {custom && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleReset(def.type)}
                        disabled={isResetting || isSaving}
                        className="text-xs text-muted-foreground hover:text-destructive h-8"
                        title="Revert this template back to system default"
                      >
                        {isResetting ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5 mr-1" />}
                        Reset
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => handleSave(def.type)}
                      disabled={isSaving || isResetting}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-8 text-xs shadow-sm"
                    >
                      {isSaving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
                      Save Template
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-4">
                {/* Variable Pills */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      Click any tag to insert placeholder into template:
                    </span>
                    <span className="text-[11px] text-muted-foreground/80">Replaced automatically when sending</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {def.variables.map(v => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => insertVariable(def.type, v.key)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono bg-muted/60 hover:bg-primary/15 hover:text-primary hover:border-primary/30 border border-border/80 transition-colors cursor-pointer text-foreground"
                        title={`Inserts {${v.key}} (Sample: "${v.sample}")`}
                      >
                        <span>{`{${v.key}}`}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Template Textarea */}
                <div className="space-y-1.5">
                  <textarea
                    value={templates[def.type] || ''}
                    onChange={(e) => handleContentChange(def.type, e.target.value)}
                    rows={6}
                    dir="auto"
                    className="w-full rounded-xl bg-background border border-border p-3.5 text-sm font-sans text-foreground leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-y"
                    placeholder="Enter your custom message template here..."
                  />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                    <span>Supports both Roman Urdu and Nastaliq Urdu script. Line breaks are preserved.</span>
                    <span>{(templates[def.type] || '').length} characters</span>
                  </div>
                </div>

                {/* Live Preview WhatsApp Message Bubble */}
                {showPreview && (
                  <div className="pt-2 animate-in fade-in duration-300">
                    <div className="rounded-xl bg-[#0b141a] dark:bg-[#111b21] p-4 border border-[#222e35] shadow-inner text-[#e9edef]">
                      <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#222e35] text-xs text-[#8696a0]">
                        <span className="flex items-center gap-1.5 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#00a884]" />
                          WhatsApp Message Preview (Sample Parent View):
                        </span>
                        <span>Now</span>
                      </div>
                      <div className="bg-[#202c33] p-3.5 rounded-lg text-sm text-[#e9edef] whitespace-pre-wrap leading-relaxed shadow-sm font-sans">
                        {getSampleRendered(def)}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
