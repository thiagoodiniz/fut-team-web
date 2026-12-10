import { useLocation } from 'react-router-dom'

export function useAppHeader() {
  const { pathname } = useLocation()

  const title = getHeaderTitle(pathname)
  const showBack = shouldShowBack(pathname)

  return { title, showBack }
}

function getHeaderTitle(pathname: string) {
  if (/\/matches\/[^/]+\/lineup/.test(pathname)) return 'Formação'
  if (/\/matches\/[^/]+$/.test(pathname)) return 'Detalhes do jogo'
  if (/\/matches/.test(pathname)) return 'Jogos'
  if (/\/players/.test(pathname)) return 'Jogadores'
  if (/\/seasons/.test(pathname)) return 'Temporadas'
  if (/\/ranking\/scorers/.test(pathname)) return 'Artilharia Completa'
  if (/\/ranking\/attendance/.test(pathname)) return 'Presença Completa'
  if (/\/ranking\/contributions\/[^/]+/.test(pathname)) return 'Contribuições do Jogador'
  if (/\/ranking\/contributions/.test(pathname)) return 'Contribuições'
  if (/\/team\/members/.test(pathname)) return 'Gerenciar Membros'
  if (/\/team\/settings/.test(pathname)) return 'Configurações do Time'
  if (/\/team/.test(pathname)) return 'Meu Clube'
  if (/\/finance/.test(pathname)) return 'Financeiro'
  return 'Home'
}

function shouldShowBack(pathname: string) {
  if (/\/matches\/[^/]+\/lineup/.test(pathname)) return true
  if (/\/matches\/[^/]+$/.test(pathname)) return true
  if (/\/ranking\//.test(pathname)) return true
  if (/\/team\/members/.test(pathname)) return true
  if (/\/team\/settings/.test(pathname)) return true
  return false
}
