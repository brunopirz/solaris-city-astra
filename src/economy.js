import { storefronts } from './world.js'
import { catalog, starter } from './fleet.js'
import { dist, quat } from './physics.js'

// Same order as the storefront sign atlas. Interaction points sit five
// metres inside the open door, between the entrance and sales counter.
const shops = [
  ['Coral', 'Restaurante e café', 'restaurant', 'C'],
  ['Éter', 'Moda tropical', 'fashion', 'E'],
  ['Pista', 'Garagem, oficina e veículos', 'garage', 'G'],
  ['Impacto', 'Armas e munição', 'guns', 'A'],
  ['Vita', 'Clínica e farmácia', 'clinic', 'V'],
  ['Maré', 'Hotel e apartamentos', 'property', 'M'],
  ['Lume', 'Posto e conveniência', 'station', 'L']
]

export const venues = storefronts.map(([door, z, brand]) => {
  const [name, desc, type, icon] = shops[brand]
  return { name, desc, x: door - 5, z, type, icon }
})

export const secrets = [
  { x: -383, z: 381 }, { x: -380, z: -380 }, { x: 335, z: 380 },
  { x: 410, z: -295 }, { x: 410, z: 162 }
]

export const wardrobe = [
  ['Hibisco', 0xed543c], ['Maré alta', 0x07a5b7], ['Caju', 0xffb722],
  ['Orquídea', 0x994eab], ['Meia-noite', 0x203059]
]
export const guns = [['Punhos', 0, 0], ['Faísca 9', 12, 275], ['Raio K', 30, 980]]

const paints = [['Turquesa', 0x08c9ba], ['Tangerina', 0xf85a23], ['Pérola', 0xfff7e6], ['Grafite', 0x353c50]]

function garage(g, venue) {
  const fleet = g.fleet
  const owned = fleet.list.filter(c => c.own)
  const placeCar = (type, existing) => {
    // Try adjacent curb spaces if another car is already at the door.
    const spot = [0, -7, 7, -14, 14, -21, 21]
      .map(dz => ({ x: venue.x + 14, z: venue.z + dz }))
      .find(p => g.sim.free(p, 2.6, existing?.body)
        && fleet.list.every(c => c === existing || dist(p, c) > 6.5))
    if (!spot) return false
    const yaw = Math.PI
    if (existing) {
      const body = existing.body
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      body.setTranslation({ x: spot.x, y: .84, z: spot.z }, true)
      body.setRotation(quat(yaw), true)
      Object.assign(existing, spot, { speed: 0, steer: 0, yaw, mode: 'park' })
      existing.mesh.position.set(spot.x, .02, spot.z)
      existing.mesh.rotation.y = -yaw
    } else {
      fleet.add({ ...spot, yaw, type, own: true, color: type === starter.type ? starter.color : paints[2][1] })
    }
    g.waypoint = spot
    g.garageSelection = type
    return true
  }
  const rows = Object.entries(catalog).map(([type, [name, , , price]]) => {
    const car = owned.find(c => c.type === type)
    const available = car || type === starter.type
    return [(available ? 'Retirar ' : 'Comprar ') + name, available ? 0 : price, () => placeCar(type, car)]
  })

  const nearby = owned.filter(c => dist(c, venue) < 29)
  const car = nearby.find(c => c.type === g.garageSelection)
    ?? nearby.sort((a, b) => dist(a, venue) - dist(b, venue))[0]
  if (!car) return rows
  const name = catalog[car.type][0]
  if (car.hp < 100) {
    rows.unshift(['Reparar ' + name, Math.ceil((100 - car.hp) * 1.5), () => { car.hp = 100 }])
  }
  for (const [paint, hex] of paints) {
    if (hex !== car.color) rows.push([name + ' · ' + paint, 95, () => {
      car.mesh.userData.paint(hex)
      car.color = hex
    }])
  }
  return rows
}

// Shop callbacks only apply goods. The caller handles payment, saving and
// menu refresh. A false result cancels the transaction before payment.
export function wares(g, venue) {
  const d = g.data
  const meal = (name, amount, cost) => [name, cost, () => {
    if (d.hp >= 100 && g.stamina >= 100) return false
    d.hp = Math.min(100, d.hp + amount)
    g.stamina = 100
  }]
  const medicine = ['Kit médico', 65, () => { d.med++ }]
  const repairs = ['Kit de reparo', 100, () => { d.repair++ }]
  const ammo = ['Munição · 36 cartuchos', 70, () => { d.ammo += 36 }]
  const sleep = ['Descansar 6 horas', d.home ? 0 : 80, () => {
    d.hour = (d.hour + 6) % 24
    d.hp = g.stamina = 100
  }]

  switch (venue.type) {
    case 'restaurant':
      return [meal('Suco de caju · +15 de vida', 15, 10),
        meal('Arroz de mariscos · +45 de vida', 45, 28),
        meal('Menu da casa · Vida completa', 100, 48)]
    case 'clinic':
      return [medicine, ['Atendimento · Vida completa', 38, () => {
        if (d.hp >= 100) return false
        d.hp = 100
      }]]
    case 'station':
      return [repairs, medicine, ammo, meal('Café e pão de queijo · +20 de vida', 20, 16)]
    case 'fashion':
      return wardrobe.flatMap(([name, hex], i) => {
        if (i === d.dress) return []
        const owned = d.clothes.includes(i)
        return [[(owned ? 'Vestir ' : 'Comprar ') + name, owned ? 0 : 115, () => {
          if (!owned) d.clothes.push(i)
          d.dress = i
          g.hero.userData.dress(hex)
        }]]
      })
    case 'guns':
      return [ammo, ...guns.flatMap(([name, , price], i) => {
        if (!i || d.owned.includes(i)) return []
        return [['Comprar ' + name, price, () => {
          d.owned.push(i)
          d.mag[i] = guns[i][1]
          if (g.combat) g.combat.reload = 0
          d.gun = i
        }]]
      })]
    case 'property':
      if (!d.home) return [sleep, ['Apartamento · +$150 por missão', 1650, () => { d.home = true }]]
      return d.rent > 0 ? [sleep, ['Receber aluguel · $' + d.rent, 0, () => {
        d.cash += d.rent
        d.rent = 0
      }]] : [sleep]
    case 'garage':
      return [...garage(g, venue), repairs]
    default:
      throw new RangeError('Estabelecimento desconhecido')
  }
}
