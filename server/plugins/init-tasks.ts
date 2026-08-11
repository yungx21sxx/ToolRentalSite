import { initServerTasks } from '../tasks/init'

export default defineNitroPlugin(() => {
  initServerTasks()
})
