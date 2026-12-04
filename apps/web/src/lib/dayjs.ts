import dayjs from 'dayjs'
import 'dayjs/locale/pt-br'
import localizedFormat from 'dayjs/plugin/localizedFormat.js'
import relativeTime from 'dayjs/plugin/relativeTime.js'

// dayjs.locale('pt-br')
dayjs.extend(relativeTime)
dayjs.extend(localizedFormat)

export { dayjs }
