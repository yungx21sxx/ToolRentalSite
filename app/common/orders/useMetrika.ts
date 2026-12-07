const METRIKA_ID = 114925342

function reachGoal(goal: string) {
  if (!import.meta.client || !window.ym) {
    return
  }

  window.ym(METRIKA_ID, 'reachGoal', goal)
}

export function useMetrika() {
  function bookingSubmit() {
    reachGoal('booking_submit')
  }

  function buySubmit() {
    reachGoal('buy_submit')
  }

  return {
    bookingSubmit,
    buySubmit
  }
}
