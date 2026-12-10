import React from 'react'
import { Empty, Tag, Typography, theme, Skeleton, message } from 'antd'
import {
  CalendarOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  EnvironmentOutlined,
  ExclamationCircleFilled,
  RightOutlined,
  TrophyOutlined,
  WalletOutlined,
} from '@ant-design/icons'
import { Navigate, useParams } from 'react-router-dom'
import posthog from 'posthog-js'
import { useSeason } from '../contexts/SeasonContext'
import { useTeam } from '../contexts/TeamContext'
import {
  getPlayerContributions,
  type PlayerContributionMatchDTO,
  type PlayerContributionsDetailDTO,
} from '../../services/finance.service'
import { PlayerAvatar } from '../components/PlayerAvatar'
import { MatchDetailsModal } from '../components/MatchDetailsModal'
import { useAppTheme } from '../../theme/ThemeProvider'
import { APP_COLORS } from '../../theme/theme'
import { formatCents } from '../../utils/money'

const { Text, Title } = Typography

type Filter = 'ALL' | 'CONTRIBUTED' | 'NOT_CONTRIBUTED'

function formatMatchDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
}

export function ContributionPlayerMatchesPage() {
  const { token } = theme.useToken()
  const { isDark } = useAppTheme()
  const { season } = useSeason()
  const { slug, playerId } = useParams<{ slug: string; playerId: string }>()
  const { isAdmin, team, loading: teamLoading } = useTeam()

  const [loading, setLoading] = React.useState(true)
  const [data, setData] = React.useState<PlayerContributionsDetailDTO | null>(null)
  const [filter, setFilter] = React.useState<Filter>('ALL')
  const [selectedMatchId, setSelectedMatchId] = React.useState<string | null>(null)

  const canView = isAdmin && !!team?.financeEnabled

  React.useEffect(() => {
    if (!playerId || !season?.id || !canView) return
    let cancelled = false

    setLoading(true)
    getPlayerContributions(playerId, season.id)
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch(() => {
        if (!cancelled) {
          setData(null)
          message.error('Erro ao carregar contribuições do jogador')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [playerId, season?.id, canView])

  if (!teamLoading && !canView) {
    return <Navigate to={slug ? `/${slug}` : '/app/home'} replace />
  }

  if (loading) {
    return (
      <div
        style={{
          background: token.colorBgContainer,
          border: `1px solid ${token.colorBorderSecondary}`,
          borderRadius: 16,
          padding: '20px 24px',
        }}
      >
        <Skeleton active paragraph={{ rows: 5 }} />
      </div>
    )
  }

  if (!data) return <Empty description="Jogador não encontrado" />

  const green = isDark ? APP_COLORS.winDark : APP_COLORS.winLight
  const orange = isDark ? APP_COLORS.drawDark : APP_COLORS.drawLight
  const red = isDark ? APP_COLORS.lossDark : APP_COLORS.lossLight

  const { stats } = data
  const pctColor = stats.percentage >= 70 ? green : stats.percentage >= 40 ? orange : red
  const playerName = data.player.nickname || data.player.name

  const filteredMatches = data.matches.filter((m) => {
    if (filter === 'CONTRIBUTED') return m.contributionCents !== null
    if (filter === 'NOT_CONTRIBUTED') return m.present && m.contributionCents === null
    return true
  })

  function statusOf(match: PlayerContributionMatchDTO) {
    const contributed = match.contributionCents !== null
    if (contributed && match.present)
      return { label: 'Contribuiu', color: green, icon: CheckCircleFilled, faded: false }
    if (contributed)
      return {
        label: 'Contribuiu (ausente)',
        color: token.colorPrimary,
        icon: CheckCircleFilled,
        faded: false,
      }
    if (match.present)
      return { label: 'Não contribuiu', color: red, icon: ExclamationCircleFilled, faded: false }
    return {
      label: 'Ausente',
      color: token.colorTextTertiary,
      icon: CloseCircleFilled,
      faded: true,
    }
  }

  const filterChips: Array<{ key: Filter; label: string }> = [
    { key: 'ALL', label: `Todos (${data.matches.length})` },
    { key: 'CONTRIBUTED', label: `Contribuiu (${stats.contributedMatches})` },
    { key: 'NOT_CONTRIBUTED', label: `Não contribuiu (${stats.presentWithoutContribution})` },
  ]

  const cardStyle: React.CSSProperties = {
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: 16,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 16 }}>
      {/* Player Header */}
      <div style={{ ...cardStyle, padding: '16px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <PlayerAvatar playerId={data.player.id} name={playerName} size={48} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Title level={5} style={{ margin: 0 }}>
              {playerName}
            </Title>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Contribuiu em {stats.contributedMatches} de {stats.matchesPlayed}{' '}
              {stats.matchesPlayed === 1 ? 'jogo' : 'jogos'}
            </Text>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <Text
              strong
              style={{ fontSize: 22, color: pctColor, lineHeight: 1, display: 'block' }}
            >
              {stats.percentage}%
            </Text>
            <Text type="secondary" style={{ fontSize: 11 }}>
              contribuição
            </Text>
          </div>
        </div>

        <div
          style={{
            height: 4,
            background: token.colorFillTertiary,
            borderRadius: 99,
            overflow: 'hidden',
            marginTop: 12,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${stats.percentage}%`,
              background: pctColor,
              borderRadius: 99,
            }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
            marginTop: 14,
          }}
        >
          {[
            { label: 'Total', value: formatCents(stats.totalCents), color: token.colorPrimary },
            { label: 'Em jogos', value: formatCents(stats.matchCents) },
            { label: 'Avulsas', value: formatCents(stats.otherCents) },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                background: token.colorFillQuaternary,
                borderRadius: 10,
                padding: '8px 10px',
                textAlign: 'center',
              }}
            >
              <Text
                strong
                style={{ fontSize: 13, display: 'block', color: s.color, lineHeight: 1.3 }}
              >
                {s.value}
              </Text>
              <Text type="secondary" style={{ fontSize: 11 }}>
                {s.label}
              </Text>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {filterChips.map((chip) => (
          <Tag.CheckableTag
            key={chip.key}
            checked={filter === chip.key}
            onChange={() => setFilter(chip.key)}
            style={{ padding: '4px 12px', borderRadius: 999, fontSize: 12, margin: 0 }}
          >
            {chip.label}
          </Tag.CheckableTag>
        ))}
      </div>

      {/* Match List */}
      {filteredMatches.length === 0 ? (
        <div style={{ ...cardStyle, padding: 32 }}>
          <Empty description="Nenhum jogo para este filtro" />
        </div>
      ) : (
        <div style={{ ...cardStyle, overflow: 'hidden' }}>
          {filteredMatches.map((match, i) => {
            const status = statusOf(match)
            const StatusIcon = status.icon
            const hasScore = match.ourScore !== null && match.theirScore !== null
            const resultTag = !hasScore
              ? 'default'
              : match.ourScore! > match.theirScore!
                ? 'success'
                : match.ourScore! < match.theirScore!
                  ? 'error'
                  : 'warning'

            return (
              <div
                key={match.id}
                onClick={() => {
                  posthog.capture('player_contribution_match_clicked', { match_id: match.id })
                  setSelectedMatchId(match.id)
                }}
                style={{
                  borderLeft: `3px solid ${status.faded ? token.colorFillTertiary : status.color}`,
                  borderBottom:
                    i < filteredMatches.length - 1
                      ? `1px solid ${token.colorFillQuaternary}`
                      : 'none',
                  opacity: status.faded ? 0.65 : 1,
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '12px 20px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                          marginBottom: 4,
                        }}
                      >
                        <Text strong style={{ fontSize: 14 }}>
                          {match.opponent || 'Sem adversário'}
                        </Text>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <StatusIcon style={{ fontSize: 13, color: status.color }} />
                          <Text style={{ fontSize: 11, color: status.color, fontWeight: 600 }}>
                            {status.label}
                          </Text>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CalendarOutlined
                            style={{ fontSize: 11, color: token.colorTextSecondary }}
                          />
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {formatMatchDate(match.date)}
                          </Text>
                        </div>
                        {(match.competition || match.competitionPhase) && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <TrophyOutlined
                              style={{ fontSize: 11, color: token.colorTextSecondary }}
                            />
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {[match.competition, match.competitionPhase]
                                .filter(Boolean)
                                .join(' - ')}
                            </Text>
                          </div>
                        )}
                        {match.location && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <EnvironmentOutlined
                              style={{ fontSize: 11, color: token.colorTextSecondary }}
                            />
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {match.location}
                            </Text>
                          </div>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-end',
                        gap: 6,
                        flexShrink: 0,
                      }}
                    >
                      <Tag
                        color={resultTag}
                        style={{
                          margin: 0,
                          fontWeight: 700,
                          fontSize: 13,
                          padding: '2px 10px',
                          borderRadius: 999,
                        }}
                      >
                        {hasScore ? `${match.ourScore} x ${match.theirScore}` : 'Sem placar'}
                      </Tag>
                      {match.contributionCents !== null && (
                        <Text strong style={{ fontSize: 13, color: green }}>
                          {formatCents(match.contributionCents)}
                        </Text>
                      )}
                    </div>
                  </div>

                  <Text
                    strong
                    style={{
                      fontSize: 12,
                      color: token.colorPrimary,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    Ver detalhes <RightOutlined style={{ fontSize: 9 }} />
                  </Text>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Other contributions (not linked to a match) */}
      {data.otherContributions.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Text
            strong
            style={{
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: token.colorTextSecondary,
            }}
          >
            Contribuições avulsas
          </Text>
          <div style={{ ...cardStyle, overflow: 'hidden' }}>
            {data.otherContributions.map((t, i) => (
              <div
                key={t.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 20px',
                  borderBottom:
                    i < data.otherContributions.length - 1
                      ? `1px solid ${token.colorFillQuaternary}`
                      : 'none',
                }}
              >
                <WalletOutlined style={{ fontSize: 16, color: token.colorTextSecondary }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Text strong style={{ fontSize: 13, display: 'block' }}>
                    {t.description}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {new Date(t.date).toLocaleDateString('pt-BR')}
                    {t.category ? ` • ${t.category}` : ''}
                  </Text>
                </div>
                <Text strong style={{ fontSize: 13, color: green, flexShrink: 0 }}>
                  {formatCents(t.amountCents)}
                </Text>
              </div>
            ))}
          </div>
        </div>
      )}

      <MatchDetailsModal matchId={selectedMatchId} onClose={() => setSelectedMatchId(null)} />
    </div>
  )
}
