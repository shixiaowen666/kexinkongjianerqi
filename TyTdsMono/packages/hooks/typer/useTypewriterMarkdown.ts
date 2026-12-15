import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({
  html: true,
  breaks: true,
  linkify: true
})

interface TypewriterOptions {
  /** 每次输出间隔（ms） */
  speed?: number
  /** 每次输出字符数 */
  chunkSize?: number
}

interface TypewriterMessage {
  renderContent: string
  renderThought?: string
}

interface TypewriterTask {
  queue: string[]
  timer: ReturnType<typeof setInterval> | null
  finished?: boolean
}

export function useTypewriterMarkdown(options: TypewriterOptions = {}) {
  const speed = options.speed ?? 16
  const chunkSize = options.chunkSize ?? 3

  const taskMap = new WeakMap<TypewriterMessage, TypewriterTask>()
  const thoughtTaskMap = new WeakMap<TypewriterMessage, TypewriterTask>()

  function append(message: TypewriterMessage, text: string) {
    if (!text) return

    let task = taskMap.get(message)

    if (!task) {
      task = {
        queue: [],
        timer: null,
        finished: false
      }

      taskMap.set(message, task)
    }

    task.queue.push(...text)

    start(message, task)
  }

  function appendThought(message: TypewriterMessage, text: string) {
    let task = thoughtTaskMap.get(message)

    if (!task) {
      task = {
        queue: [],
        timer: null
      }

      thoughtTaskMap.set(message, task)
    }

    task.queue.push(...text)

    if (task.timer) return

    task.timer = setInterval(() => {
      if (!task!.queue.length) {
        clearInterval(task!.timer!)
        task!.timer = null
        return
      }

      message.renderThought = (message.renderThought ?? '') + task!.queue.splice(0, 2).join('')
    }, 20)
  }

  function start(message: TypewriterMessage, task: TypewriterTask) {
    if (task.timer) return

    task.timer = setInterval(() => {
      if (!task.queue.length) {
        if (task.finished) {
          clearInterval(task.timer!)
          task.timer = null
        }
        return
      }

      const chunk = task.queue.splice(0, chunkSize).join('')

      message.renderContent += chunk
    }, speed)
  }

  function finish(message: TypewriterMessage) {
    const task = taskMap.get(message)

    if (!task) return

    task.finished = true

    if (!task.queue.length) {
      clearInterval(task.timer!)
      task.timer = null
    }
  }

  function stop(message: TypewriterMessage) {
    const task = taskMap.get(message)

    if (!task) return

    clearInterval(task.timer!)

    task.queue = []
    task.timer = null
  }

  function flush(message: TypewriterMessage) {
    const task = taskMap.get(message)

    if (!task) return

    if (task.queue.length) {
      message.renderContent += task.queue.join('')
      task.queue = []
    }

    clearInterval(task.timer!)
    task.timer = null
  }

  return {
    append,
    appendThought,
    finish,
    stop,
    flush
  }
}

function hasUnclosedCodeBlock(text: string): boolean {
  const matches = text.match(/```/g)

  return !!matches && matches.length % 2 !== 0
}

export function renderMarkdown(content: string = ''): string {
  const text = hasUnclosedCodeBlock(content) ? content + '\n```' : content

  return md.render(text)
}
