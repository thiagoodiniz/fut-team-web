import React from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Typography, Empty, theme, FloatButton, Skeleton, message } from 'antd'
import { CalendarOutlined, RightOutlined } from '@ant-design/icons'
import posthog from 'posthog-js'
import {
  getContributionsRanking,
  type PlayerContributionDTO,
} from '../../services/finance.service'
import { PlayerAvatar } from '../components/PlayerAvatar'
import { useSeason } from '../contexts/SeasonContext'
import { useTeam } from '../contexts/TeamContext'
import { useIsPWA } from '../hooks/useIsPWA'
import { useAppTheme } from '../../theme/ThemeProvider'
import { APP_COLORS } from '../../theme/theme'
import { formatCents } from '../../utils/money'

const { Text } = Typography

function rankBg(index: number, fallback: string) {
  if (index === 0) return APP_COLORS.gold
  if (index === 1) return APP_COLORS.silver
  if (index === 2) return APP_COLORS.bronze
  return fallback
}

function rankTextColor(index: number, fallback: string) {
  if (index === 0) return '#1a1a1a'
  if (index === 1 || index === 2) return '#ffffff'
  return fallback
}

export function ContributionsTotalPage() {
  const { token } = theme.useToken()
  const { isDark, clubColors } = useAppTheme()
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { season } = useSeason()
  const { isAdmin, team, loading: teamLoading } = useTeam()
  const isPWA = useIsPWA()
  const [loading, setLoading] = React.useState(true)
  const [contributions, setContributions] = React.useState<PlayerContributionDTO[] | null>(
    null,
  )

  const canView = isAdmin && !!team?.financeEnabled

  React.useEffect(() => {
    if (!season || !canView) return
    let cancelled = false

    setLoading(true)
    getContributionsRanking(season.id)
      .then((data) => {
        if (!cancelled) setContributions(data)
      })
      .catch(() => {
        if (!cancelled) message.error('Erro ao carregar contribuições')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [season, canView])

  if (!teamLoading && !canView) {
    return <Navigate to={slug ? `/${slug}` : '/app/home'} replace />
  }

  if (loading && !contributions) {
    return (
      <div
        style={{
          background: token.colorBgContainer,
          border: `1px solid ${token.colorBorderSecondary}`,
          borderRadius: 16,
          padding: '20px 24px',
        }}
      >
        <Skeleton active paragraph={{ rows: 6 }} />
      </div>
    )
  }

  const list = contributions || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 16 }}>
      <div
        style={{
          background: token.colorBgContainer,
          border: `1px solid ${token.colorBorderSecondary}`,
          borderRadius: 16,
          overflow: 'hidden',
        }}
      >
        {list.length === 0 ? (
          <div style={{ padding: 32 }}>
            <Empty description="Nenhum jogador nesta temporada" />
          </div>
        ) : (
          list.map((item, index) => {
            const pctColor =
              item.percentage >= 70
                ? isDark
                  ? APP_COLORS.winDark
                  : APP_COLORS.winLight
                : item.percentage >= 40
                  ? isDark
                    ? APP_COLORS.drawDark
                    : APP_COLORS.drawLight
                  : isDark
                    ? APP_COLORS.lossDark
                    : APP_COLORS.lossLight

            return (
              <div
                key={item.id}
                onClick={() => {
                  posthog.capture('contribution_item_clicked', {
                    player_id: item.id,
                    name: item.name,
                  })
                  navigate(
                    slug
                      ? `/${slug}/ranking/contributions/${item.id}/matches`
                      : `/app/ranking/contributions/${item.id}/matches`,
                  )
                }}
                style={{
                  cursor: 'pointer',
                  borderBottom:
                    index < list.length - 1
                      ? `1px solid ${token.colorFillQuaternary}`
                      : 'none',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 20px',
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background: rankBg(index, clubColors.primary),
                      color: rankTextColor(index, '#ffffff'),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {index + 1}
                  </div>

                  <PlayerAvatar
                    playerId={item.id}
                    name={item.nickname || item.name}
                    size={44}
                  />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Text strong style={{ fontSize: 15, display: 'block' }}>
                      {item.nickname || item.name}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                      Contribuiu em {item.contributedMatches} de {item.matchesPlayed}{' '}
                      {item.matchesPlayed === 1 ? 'jogo' : 'jogos'}
                    </Text>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginTop: 4,
                      }}
                    >
                      <div
                        style={{
                          flex: 1,
                          height: 4,
                          background: token.colorFillTertiary,
                          borderRadius: 99,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${item.percentage}%`,
                            background: pctColor,
                            borderRadius: 99,
                            transition: 'width 0.3s',
                          }}
                        />
                      </div>
                      <Text
                        style={{
                          fontSize: 12,
                          color: pctColor,
                          fontWeight: 600,
                          minWidth: 32,
                          flexShrink: 0,
                        }}
                      >
                        {item.percentage}%
                      </Text>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <Text
                      strong
                      style={{
                        fontSize: 15,
                        lineHeight: 1,
                        display: 'block',
                        color: token.colorPrimary,
                      }}
                    >
                      {formatCents(item.totalCents)}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      total
                    </Text>
                  </div>

                  <RightOutlined
                    style={{ fontSize: 12, color: token.colorTextSecondary, flexShrink: 0 }}
                  />
                </div>

                {item.lastContribution && (
                  <div style={{ paddingBottom: 12, paddingLeft: 84, paddingRight: 20 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        background: token.colorFillQuaternary,
                        padding: '6px 10px',
                        borderRadius: 8,
                      }}
                    >
                      <CalendarOutlined
                        style={{
                          fontSize: 12,
                          color: token.colorTextSecondary,
                          flexShrink: 0,
                        }}
                      />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        Última:{' '}
                        <Text strong style={{ fontSize: 12 }}>
                          {new Date(item.lastContribution.date).toLocaleDateString('pt-BR')}
                        </Text>{' '}
                        vs {item.lastContribution.opponent || 'Adversário'}
                      </Text>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      <FloatButton.BackTop
        style={{ right: '50%', transform: 'translateX(50%)', bottom: isPWA ? 124 : 92 }}
      />
    </div>
  )
}
