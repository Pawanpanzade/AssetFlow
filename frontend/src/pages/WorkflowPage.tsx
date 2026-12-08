import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CirclePause,
  CirclePlay,
  Database,
  Globe,
  LockKeyhole,
  Server,
  ShieldCheck,
} from 'lucide-react'

interface WorkflowStep {
  label: string
  layer: string
  icon: typeof Globe
  title: string
  detail: string
  code: string
  color: string
}

const workflows: Record<string, { name: string; summary: string; steps: WorkflowStep[] }> = {
  login: {
    name: 'Login and session',
    summary: 'How a user moves from the login form to a protected dashboard session.',
    steps: [
      {
        label: '1. User action',
        layer: 'Browser',
        icon: Globe,
        title: 'The user submits the login form',
        detail: 'LoginPage validates the email and password, then calls the auth service.',
        code: "authService.login({ email, password })",
        color: 'bg-sky-500',
      },
      {
        label: '2. API request',
        layer: 'Frontend service',
        icon: ArrowRight,
        title: 'POST /api/v1/auth/login',
        detail: 'apiClient sends JSON to the backend. No access token is needed for this first request.',
        code: "POST '/auth/login' { email, password }",
        color: 'bg-blue-600',
      },
      {
        label: '3. Validate input',
        layer: 'Backend middleware',
        icon: ShieldCheck,
        title: 'The request is checked',
        detail: 'The route applies the rate limiter, loginValidator, and validateRequest before the controller runs.',
        code: "loginValidator -> validateRequest",
        color: 'bg-indigo-600',
      },
      {
        label: '4. Authenticate',
        layer: 'Controller and service',
        icon: LockKeyhole,
        title: 'Credentials are verified',
        detail: 'authController.login delegates the authentication work and prepares an access token plus user data.',
        code: 'authController.login -> authService.login',
        color: 'bg-violet-600',
      },
      {
        label: '5. Session response',
        layer: 'Browser',
        icon: CheckCircle2,
        title: 'The frontend stores the token',
        detail: 'The response returns to auth.service.ts. The token is stored, the user is loaded into AuthContext, and the app navigates to the dashboard.',
        code: 'setAccessToken(accessToken) -> /dashboard',
        color: 'bg-emerald-600',
      },
    ],
  },
  asset: {
    name: 'Create an asset',
    summary: 'How an authorized asset manager creates an asset and receives the saved record.',
    steps: [
      {
        label: '1. User action',
        layer: 'Browser',
        icon: Globe,
        title: 'The user submits the asset form',
        detail: 'The asset page collects the name, category, serial number, department, and optional purchase cost.',
        code: "assetService.createAsset(input)",
        color: 'bg-sky-500',
      },
      {
        label: '2. Attach identity',
        layer: 'Frontend API client',
        icon: LockKeyhole,
        title: 'The request carries the access token',
        detail: 'The apiClient request interceptor reads the token and adds an Authorization: Bearer header.',
        code: "POST '/assets' + Authorization: Bearer <token>",
        color: 'bg-blue-600',
      },
      {
        label: '3. Protect the route',
        layer: 'Backend middleware',
        icon: ShieldCheck,
        title: 'Authentication and permission run first',
        detail: 'asset.routes.ts applies authenticate, createAssetValidator, validateRequest, and ASSETS_MANAGE permission checks.',
        code: 'authenticate -> validator -> requirePermission(ASSETS_MANAGE)',
        color: 'bg-indigo-600',
      },
      {
        label: '4. Save the record',
        layer: 'Controller, service, database',
        icon: Database,
        title: 'The controller delegates to the service',
        detail: 'assetController.create passes the current user id and body to assetService.createAsset, which persists the asset in MongoDB.',
        code: 'assetController.create -> assetService.createAsset -> Asset model',
        color: 'bg-violet-600',
      },
      {
        label: '5. Return the result',
        layer: 'API response',
        icon: Server,
        title: 'The new asset comes back to the page',
        detail: 'The backend responds with status 201 and an API envelope. The frontend receives the saved asset and refreshes its view.',
        code: "201 { success: true, data: asset }",
        color: 'bg-emerald-600',
      },
    ],
  },
}

export function WorkflowPage() {
  const [workflowKey, setWorkflowKey] = useState<'login' | 'asset'>('login')
  const [activeStep, setActiveStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const workflow = workflows[workflowKey]
  const step = workflow.steps[activeStep]
  const StepIcon = step.icon

  useEffect(() => {
    setActiveStep(0)
  }, [workflowKey])

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(() => {
      setActiveStep((current) => (current + 1) % workflow.steps.length)
    }, 3200)
    return () => window.clearInterval(timer)
  }, [isPlaying, workflow.steps.length])

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-blue-700">
            <ArrowLeft className="size-4" /> Back to AssetFlow
          </Link>
          <span className="text-sm font-semibold tracking-wide text-blue-700">TECHNICAL WORKFLOW</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
        <div className="max-w-3xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">Understand the system</p>
          <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950 md:text-5xl">What happens after you click?</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">Follow a real request through AssetFlow in plain language. Each step names the part of the code responsible for the work.</p>
        </div>

        <div className="mt-10 flex flex-wrap gap-3 border-b border-slate-200 pb-5">
          {(Object.keys(workflows) as Array<'login' | 'asset'>).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setWorkflowKey(key)}
              className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors ${workflowKey === key ? 'bg-blue-700 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700'}`}
            >
              {workflows[key].name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsPlaying((playing) => !playing)}
            className="ml-auto inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700"
          >
            {isPlaying ? <CirclePause className="size-4" /> : <CirclePlay className="size-4" />}
            {isPlaying ? 'Pause animation' : 'Play animation'}
          </button>
        </div>

        <p className="mt-6 text-slate-600">{workflow.summary}</p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="relative rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="absolute left-[2.15rem] top-12 bottom-12 w-px bg-slate-200" />
            <div className="space-y-6">
              {workflow.steps.map((item, index) => {
                const Icon = item.icon
                const isActive = index === activeStep
                return (
                  <button
                    type="button"
                    key={item.label}
                    onClick={() => {
                      setActiveStep(index)
                      setIsPlaying(false)
                    }}
                    className="relative flex w-full items-start gap-4 text-left"
                  >
                    <span className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-white ${isActive ? item.color : 'bg-slate-300'} transition-colors`}>
                      <Icon className="size-4" />
                    </span>
                    <span className={`pt-1 text-sm font-semibold ${isActive ? 'text-blue-800' : 'text-slate-500'}`}>
                      {item.label}
                      <span className="mt-1 block text-xs font-normal text-slate-400">{item.layer}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="min-h-[360px] rounded-lg border border-slate-200 bg-white p-7 shadow-sm md:p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${workflowKey}-${activeStep}`}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.25 }}
              >
                <div className={`flex size-12 items-center justify-center rounded-md text-white ${step.color}`}>
                  <StepIcon className="size-6" />
                </div>
                <p className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">{step.layer}</p>
                <h2 className="mt-3 text-2xl font-bold text-slate-950">{step.title}</h2>
                <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">{step.detail}</p>
                <pre className="mt-8 overflow-x-auto rounded-md bg-slate-950 p-4 text-sm leading-6 text-blue-100"><code>{step.code}</code></pre>
                <div className="mt-8 flex items-center justify-between">
                  <button type="button" onClick={() => setActiveStep((activeStep - 1 + workflow.steps.length) % workflow.steps.length)} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700">
                    <ArrowLeft className="size-4" /> Previous
                  </button>
                  <span className="text-sm text-slate-400">{activeStep + 1} of {workflow.steps.length}</span>
                  <button type="button" onClick={() => setActiveStep((activeStep + 1) % workflow.steps.length)} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700">
                    Next <ArrowRight className="size-4" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="mt-8 flex items-start gap-3 border-l-4 border-blue-600 bg-blue-50 px-5 py-4 text-sm leading-6 text-slate-700">
          <CheckCircle2 className="mt-1 size-4 shrink-0 text-blue-700" />
          <p><strong>Shared rule:</strong> every protected request follows the same basic pattern: frontend service call, API client token, backend middleware, controller, service/database, then an API response.</p>
        </div>
      </section>
    </main>
  )
}
