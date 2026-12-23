import { useCountRequest } from '../stores/count-request'

export const requestCount = () =>
  useCountRequest.setState(({ requests }) => ({ requests: requests + 1 }))
