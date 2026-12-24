import { useState, useEffect } from 'react'
import { ClipboardList } from 'lucide-react'
import { api } from '@/services/api'
import type { Venda } from '@shared/types'
import { formatarMoeda } from '@/utils/format'

interface Props {
  onVoltar: () => void
}

export default function Vendas({ onVoltar }: Props) {
  const [vendas, setVendas] = useState<Venda[]>([])
  const [carregando, setCarregando] = useState(true)
  const [totalVendas, setTotalVendas] = useState(0)
  const [totalValor, setTotalValor] = useState(0)

  useEffect(() => {
    const carregar = async () => {
      setCarregando(true)
      try {
        const lista = await api.listarVendas()
        setVendas(lista as Venda[])
        const total = lista.reduce((acc, v) => acc + v.valor, 0)
        setTotalValor(total)
        setTotalVendas(lista.length)
      } catch {
        setVendas([])
        setTotalVendas(0)
        setTotalValor(0)
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [])

  return (
    <div className="flex flex-col h-full w-full p-[3rem] overflow-y-auto">
      <div className="flex items-center justify-between mb-[3rem]">
        <div className="text-6xl font-black tracking-tight">
          Vendas
        </div>
        <button
          onClick={onVoltar}
          className="btn-totem-secondary h-20 w-20 min-w-[200px]"
        >
          Voltar
        </button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-[2rem] mb-[4rem]">
        <div className="panel-totem p-[3rem]">
          <div className="text-[1.5rem] text-slate-400 mb-[1rem]">Total de Vendas</div>
          <div className="text-[5rem] font-bold text-white">{totalVendas}</div>
        </div>
        <div className="panel-totem p-[3rem]">
          <div className="text-[1.5rem] text-slate-400 mb-[1rem]">Valor Total</div>
          <div className="text-[5rem] font-bold text-emerald-400 tabular-nums">
            {formatarMoeda(totalValor)}
          </div>
        </div>
        <div className="panel-totem p-[3rem]">
          <div className="text-[1.5rem] text-slate-400 mb-[1rem]">Ticket Médio</div>
          <div className="text-[5rem] font-bold text-white tabular-nums">
            {formatarMoeda(totalVendas > 0 ? totalValor / totalVendas : 0)}
          </div>
        </div>
      </div>

      {/* Lista de vendas */}
      <div className="panel-totem w-full max-w-[900px] mx-auto">
        <div className="text-[3rem] font-bold text-white mb-[3rem]">
          Histórico de Vendas
        </div>

        {carregando ? (
          <div className="flex flex-col items-center justify-center h-[300px]">
            <div className="text-[3rem] font-bold text-white animate-pulse mb-[1rem]">
              Carregando…
            </div>
          </div>
        ) : vendas.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-[4rem] text-center">
            <ClipboardList size={64} className="text-slate-700 mb-[1rem]" aria-hidden />
            <div className="text-[2rem] font-bold text-slate-400">
              Nenhuma venda registrada
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-700 mb-[1rem]">
                  <th className="pb-[1rem] text-[1.5rem] text-slate-400 font-bold">
                    Produto
                  </th>
                  <th className="pb-[1rem] text-[1.5rem] text-slate-400 font-bold">
                    Valor
                  </th>
                  <th className="pb-[1rem] text-[1.5rem] text-slate-400 font-bold">
                    Data
                  </th>
                  <th className="pb-[1rem] text-[1.5rem] text-slate-400 font-bold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {vendas.map((venda) => (
                  <tr
                    key={venda.id}
                    className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors duration-150"
                  >
                    <td className="py-[1.5rem] text-[1.75rem] text-white">
                      {venda.produto}
                    </td>
                    <td className="py-[1.5rem] text-[1.75rem] font-bold text-emerald-400 tabular-nums">
                      {formatarMoeda(venda.valor)}
                    </td>
                    <td className="py-[1.5rem] text-[1.5rem] text-slate-400">
                      {new Date(venda.data).toLocaleString('pt-BR')}
                    </td>
                    <td className="py-[1.5rem] text-[1.5rem]">
                      <span className="px-[1rem] py-[0.5rem] rounded-full bg-emerald-900/30 text-emerald-400 text-[1.25rem] border border-emerald-500/30">
                        Concluída
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
