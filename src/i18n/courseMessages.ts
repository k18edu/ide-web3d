import i18n from '../i18n'

export const courseMessages: Record<'zh' | 'en', Record<string, string>> = {
  en: {
    title: 'COURSES',
    close: 'Close courses',
    loading: 'Loading courses…',
    loadError: 'Unable to load the course catalog.',
    retry: 'Retry',
    three: 'Three.js',
    babylon: 'Babylon.js',
    shader: 'GLSL Shader',
    webgpu: 'WebGPU',
    react: 'React',
    vue: 'Vue',
    game: 'Game',
    courseCount: '{{count}} courses',
    back: 'Back to courses',
    courseware: 'COURSEWARE',
    homework: 'HOMEWORK',
    loadingDocument: 'Loading document…',
    documentError: 'Unable to load this document.',
    loadExample: 'Load example source',
    loadStarter: 'Load starter code',
    loadSolution: 'Load reference solution',
    loadingFiles: 'Loading files…',
    loaded: 'Loaded {{count}} files into the workspace.',
    sourceError: 'Unable to load the source files.',
    coursesTab: 'COURSES',
    cases: 'CASE GALLERY',
    filterAll: 'All',
    filterAdvanced: 'Advanced',
    progress: '{{done}} / {{total}} completed',
    markDone: 'Mark as completed',
    markedDone: 'Completed',
    prevLesson: 'Prev',
    nextLesson: 'Next',
    openCase: 'Open case',
    pathTitle: 'LEARNING PATH',
  },
  zh: {
    title: '课程',
    close: '关闭课程',
    loading: '正在加载课程…',
    loadError: '无法加载课程目录。',
    retry: '重试',
    three: 'Three.js',
    babylon: 'Babylon.js',
    shader: 'Shader 着色器',
    webgpu: 'WebGPU',
    react: 'React',
    vue: 'Vue',
    game: '游戏',
    courseCount: '{{count}} 门课程',
    back: '返回课程列表',
    courseware: '课件',
    homework: '作业说明',
    loadingDocument: '正在加载文档…',
    documentError: '无法加载该文档。',
    loadExample: '加载示例源码',
    loadStarter: '加载作业起始代码',
    loadSolution: '加载作业参考答案',
    loadingFiles: '正在加载文件…',
    loaded: '已将 {{count}} 个文件加载到工作区。',
    sourceError: '无法加载源码文件。',
    coursesTab: '课程目录',
    cases: '案例库',
    filterAll: '全部',
    filterAdvanced: '进阶',
    progress: '已完成 {{done}} / {{total}} 课',
    markDone: '标记学完',
    markedDone: '已完成',
    prevLesson: '上一课',
    nextLesson: '下一课',
    openCase: '打开案例',
    pathTitle: '学习路径',
  },
}

function interpolate(template: string, values: Record<string, string | number>) {
  return template.replace(/{{(\w+)}}/g, (_, name: string) => String(values[name] ?? ''))
}

export function tCourse(key: string, locale?: string): string {
  const active = locale ?? i18n.language ?? (typeof navigator !== 'undefined' ? navigator.language : 'en')
  const table = active.toLowerCase().startsWith('zh') ? courseMessages.zh : courseMessages.en
  return table[key] ?? courseMessages.en[key] ?? key
}

/** Resolve a course message with simple {{placeholder}} interpolation. */
export function tCourseValues(key: string, values: Record<string, string | number>, locale?: string): string {
  return interpolate(tCourse(key, locale), values)
}
