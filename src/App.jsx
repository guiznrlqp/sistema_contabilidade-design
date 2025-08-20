import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"

import {
  Home, Receipt, Users, FileText, Settings, Plus, Trash2, Edit, Search,
} from "lucide-react"

import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid,
} from "recharts"

export default function App() {
  // ---------- ESTADO ----------
  const [transactions, setTransactions] = useState([])
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState("")
  const [type, setType] = useState("income") // income | expense
  const [editingId, setEditingId] = useState(null)

  // Filtro do gráfico por ano
  const currentYear = new Date().getFullYear()
  const yearsInData = useMemo(() => {
    const ys = new Set(transactions.map(t => Number(t.date?.slice(0,4))).filter(Boolean))
    if (ys.size === 0) ys.add(currentYear)
    return Array.from(ys).sort((a,b)=>b-a)
  }, [transactions])

  const [yearSelected, setYearSelected] = useState(currentYear)

  // ---------- PERSISTÊNCIA ----------
  useEffect(() => {
    const saved = localStorage.getItem("transactions_v1")
    if (saved) setTransactions(JSON.parse(saved))
  }, [])

  useEffect(() => {
    localStorage.setItem("transactions_v1", JSON.stringify(transactions))
  }, [transactions])

  // ---------- DERIVADOS ----------
  const income = transactions.filter(t => t.amount > 0).reduce((acc, t) => acc + t.amount, 0)
  const expense = transactions.filter(t => t.amount < 0).reduce((acc, t) => acc + t.amount, 0)
  const balance = income + expense

  // Dados pro gráfico (Receitas x Despesas por mês do ano selecionado)
  const chartData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      name: new Date(0, i).toLocaleString("pt-BR", { month: "short" }),
      Receitas: 0,
      Despesas: 0,
    }))

    transactions.forEach(t => {
      if (!t.date) return
      const y = Number(t.date.slice(0,4))
      if (y !== yearSelected) return
      const m = Number(t.date.slice(5,7)) - 1
      if (m < 0 || m > 11) return
      if (t.amount >= 0) months[m].Receitas += t.amount
      else months[m].Despesas += Math.abs(t.amount)
    })

    return months
  }, [transactions, yearSelected])

  // ---------- AÇÕES ----------
  const resetForm = () => {
    setDescription("")
    setAmount("")
    setDate("")
    setType("income")
    setEditingId(null)
  }

  const addOrUpdate = () => {
    if (!description || !amount || !date) return
    const raw = parseFloat(amount)
    if (Number.isNaN(raw)) return
    const signed = type === "expense" ? -Math.abs(raw) : Math.abs(raw)

    if (editingId) {
      setTransactions(prev =>
        prev.map(t => t.id === editingId ? { ...t, description, amount: signed, date, type } : t)
      )
    } else {
      setTransactions(prev => [
        { id: crypto.randomUUID(), description, amount: signed, date, type },
        ...prev,
      ])
    }
    resetForm()
  }

  const editRow = (t) => {
    setDescription(t.description)
    setAmount(String(Math.abs(t.amount)))
    setDate(t.date || "")
    setType(t.type || (t.amount >= 0 ? "income" : "expense"))
    setEditingId(t.id)
  }

  const deleteRow = (id) => {
    setTransactions(prev => prev.filter(t => t.id !== id))
    if (editingId === id) resetForm()
  }

  const clearAll = () => {
    if (window.confirm("Tem certeza que deseja excluir TODOS os lançamentos?")) {
      setTransactions([])
      localStorage.removeItem("transactions_v1")
      resetForm()
    }
  }

  // ---------- UI ----------
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      {/* Layout com sidebar */}
      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr]">
        {/* Sidebar (desktop) */}
        <aside className="hidden md:flex min-h-screen flex-col border-r border-gray-200 dark:border-gray-800 p-6 gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-blue-600" />
            <div>
              <div className="font-extrabold leading-none">ContaPro</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Escritório Contábil</div>
            </div>
          </div>

          <nav className="flex flex-col gap-1">
            <NavItem icon={Home} label="Dashboard" active />
            <NavItem icon={Receipt} label="Lançamentos" />
            <NavItem icon={Users} label="Clientes" />
            <NavItem icon={FileText} label="Relatórios" />
            <NavItem icon={Settings} label="Configurações" />
          </nav>

          <div className="mt-auto">
            <Separator className="my-4" />
            <div className="text-xs text-gray-500">v1.0 • Demo</div>
          </div>
        </aside>

        {/* Conteúdo */}
        <main className="p-4 md:p-8">
          {/* Topbar */}
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3 w-full md:w-auto">
              {/* Botão/Marca mobile */}
              <div className="md:hidden flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-blue-600" />
                <span className="font-bold">ContaPro</span>
              </div>
              {/* Busca */}
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input className="pl-9" placeholder="Buscar lançamentos, clientes..." />
              </div>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <Avatar className="h-9 w-9">
                <AvatarImage alt="Usuário" />
                <AvatarFallback>CT</AvatarFallback>
              </Avatar>
            </div>
          </div>

          {/* Cards resumo */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard title="Receitas" value={income} tone="green" />
            <StatCard title="Despesas" value={Math.abs(expense)} tone="red" />
            <StatCard title="Saldo" value={balance} tone={balance >= 0 ? "green" : "red"} />
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-gray-500">Clientes ativos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">24</div>
                <div className="text-xs text-gray-500 mt-1">demo</div>
              </CardContent>
            </Card>
          </div>

          {/* Gráfico */}
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Receitas x Despesas por mês</CardTitle>
              <select
                className="border rounded-md px-2 py-1 bg-background"
                value={yearSelected}
                onChange={(e) => setYearSelected(Number(e.target.value))}
              >
                {yearsInData.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Receitas" />
                  <Bar dataKey="Despesas" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Form + Tabela */}
          <div className="grid lg:grid-cols-[380px_1fr] gap-6">
            {/* Formulário */}
            <Card>
              <CardHeader>
                <CardTitle>{editingId ? "Editar lançamento" : "Novo lançamento"}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder="Descrição"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    type="number"
                    placeholder="Valor (ex: 1500, 200)"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={type === "income" ? "default" : "outline"}
                    onClick={() => setType("income")}
                  >
                    Receita
                  </Button>
                  <Button
                    type="button"
                    variant={type === "expense" ? "destructive" : "outline"}
                    onClick={() => setType("expense")}
                  >
                    Despesa
                  </Button>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button onClick={addOrUpdate} className="flex-1">
                    <Plus className="w-4 h-4 mr-1" />
                    {editingId ? "Salvar alterações" : "Adicionar"}
                  </Button>
                  {editingId && (
                    <Button variant="outline" onClick={resetForm}>
                      Cancelar
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Tabela */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Lançamentos</CardTitle>
                {transactions.length > 0 && (
                  <Button variant="destructive" onClick={clearAll}>
                    <Trash2 className="w-4 h-4 mr-1" /> Limpar tudo
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                <Table>
                  <TableCaption>Histórico financeiro</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Descrição</TableHead>
                      <TableHead className="w-[120px]">Valor</TableHead>
                      <TableHead className="w-[120px]">Tipo</TableHead>
                      <TableHead className="w-[120px]">Data</TableHead>
                      <TableHead className="w-[120px] text-center">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-gray-500">
                          Sem lançamentos ainda.
                        </TableCell>
                      </TableRow>
                    ) : (
                      transactions.map((t) => (
                        <TableRow key={t.id}>
                          <TableCell>{t.description}</TableCell>
                          <TableCell className={t.amount >= 0 ? "text-green-600" : "text-red-600"}>
                            R$ {Math.abs(t.amount).toFixed(2)}
                          </TableCell>
                          <TableCell className="capitalize">
                            {t.type === "income" ? "Receita" : "Despesa"}
                          </TableCell>
                          <TableCell>{t.date || "-"}</TableCell>
                          <TableCell className="text-center">
                            <div className="flex justify-center gap-2">
                              <Button variant="outline" size="sm" onClick={() => editRow(t)}>
                                <Edit className="w-4 h-4 mr-1" /> Editar
                              </Button>
                              <Button variant="destructive" size="sm" onClick={() => deleteRow(t.id)}>
                                <Trash2 className="w-4 h-4 mr-1" /> Excluir
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}

// ---------- Componentes auxiliares ----------
function NavItem({ icon: Icon, label, active }) {
  return (
    <button
      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition
      ${active
        ? "bg-blue-600 text-white"
        : "hover:bg-gray-100 dark:hover:bg-gray-800"
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  )
}

function StatCard({ title, value, tone = "green" }) {
  const toneMap = {
    green: "text-green-600",
    red: "text-red-600",
    blue: "text-blue-600",
  }
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-gray-500">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${toneMap[tone] || ""}`}>
          R$ {Number(value).toFixed(2)}
        </div>
      </CardContent>
    </Card>
  )
}
