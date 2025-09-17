'use strict'

// Элементы формы
const form = document.getElementById('contactForm')
const submitBtn = document.getElementById('submitBtn')
const modal = document.getElementById('modalSuccess')
const closeModalBtn = document.getElementById('closeModalBtn')

const fields = {
	fullName: document.getElementById('fullName'),
	phone: document.getElementById('phone'),
	email: document.getElementById('email'),
	comment: document.getElementById('comment'),
	category: document.getElementById('category'),
	consent: document.getElementById('consent'),
}

const errors = {
	fullName: document.getElementById('errorFullName'),
	phone: document.getElementById('errorPhone'),
	email: document.getElementById('errorEmail'),
	comment: document.getElementById('errorComment'),
	category: document.getElementById('errorCategory'),
	consent: document.getElementById('errorConsent'),
}

const fieldNames = [
	'fullName',
	'phone',
	'email',
	'comment',
	'category',
	'consent',
]

// Озвучивать сообщения об ошибках (A11Y)
Object.values(errors).forEach(el => {
	if (el) el.setAttribute('aria-live', 'polite')
})

// Отслеживание взаимодействия пользователя с полями (touched)
const touched = {}
fieldNames.forEach(name => {
	touched[name] = false
})

// Функция Показать и скрыть ошибку
function showError(fieldName, message) {
	const field = fields[fieldName]
	const err = errors[fieldName]
	if (message) {
		err.textContent = message
		err.classList.add('active')
		if (field) field.classList.add('error')
		console.warn(`Validation error: ${fieldName}: ${message}`)
	} else {
		err.textContent = ''
		err.classList.remove('active')
		if (field) field.classList.remove('error')
	}
}

// Настройка валидаторов
const validators = {
	// ФИО только буквы (рус/лат), пробелы и дефисы, минимум 2 символа
	fullName: value => {
		const v = (value || '').trim()
		if (v.length < 2) return 'Введите не менее 2 символов'
		const re = /^[A-Za-zА-Яа-яЁё\-\s]+$/
		return re.test(v) || 'ФИО должно содержать только буквы, пробелы или дефис'
	},
	// Телефон проверяем по количеству цифр
	phone: value => {
		const digits = (value || '').replace(/\D+/g, '')
		if (digits.length !== 11)
			return 'Введите полный номер из 11 цифр, начиная с 7'
		const v = (value || '').trim()
		const re = /^\+7\s\d{3}\s\d{3}-\d{2}-\d{2}$/
		return re.test(v) || 'Введите номер в формате +7 999 999-99-99'
	},
	email: value => {
		const v = (value || '').trim()
		const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
		return re.test(v) || 'Введите корректный email'
	},
	category: value => value !== '' || 'Выберите категорию обращения',
	consent: checked => checked || 'Необходимо дать согласие',
	comment: value => (value || '').length <= 1000 || 'Максимум 1000 символов',
}

// Валидирует поле; если force=true - показывать ошибки независимо от touched
function validateField(name, { force = false } = {}) {
	const field = fields[name]
	const validator = validators[name]
	if (!validator) return true
	const value = field.type === 'checkbox' ? field.checked : field.value
	const result = validator(value)
	const show = force || touched[name]
	if (result === true) {
		if (show) showError(name, '')
		return true
	}
	if (show) showError(name, result)
	return false
}

function checkFormValidity() {
	const allValid = fieldNames.every(k => validateField(k))
	submitBtn.disabled = !allValid
	return allValid
}

// Маска телефона
function formatPhone(input) {
	const digits = (input || '').replace(/\D+/g, '')
	let d = digits
	if (d.length === 0) return ''
	if (d[0] !== '7') d = '7' + d
	let out = '+7'
	if (d.length > 1) out += ' ' + d.substring(1, Math.min(4, d.length))
	if (d.length > 4) out += ' ' + d.substring(4, Math.min(7, d.length))
	if (d.length > 7) out += '-' + d.substring(7, Math.min(9, d.length))
	if (d.length > 9) out += '-' + d.substring(9, Math.min(11, d.length))
	return out
}

// Валидация ФИО
fields.fullName.addEventListener('input', e => {
	const el = e.target
	const before = el.value
	const pos = el.selectionStart
	const filtered = before.replace(/[^A-Za-zА-Яа-яЁё\-\s]/g, '')
	if (filtered !== before) {
		const diff = before.length - filtered.length
		el.value = filtered
		el.selectionStart = el.selectionEnd = Math.max(0, pos - diff)
	}
	touched.fullName = true
})

// Валидация телефона
fields.phone.addEventListener('input', e => {
	const el = e.target
	touched.phone = true
	const raw = el.value
	const caret = el.selectionStart
	const digitCountBefore = digitsBeforeCaret(raw, caret)

	// Помощники для работы с курсором и цифрами
	function digitsBeforeCaret(value, caretPos) {
		let count = 0
		for (let i = 0; i < Math.min(caretPos, value.length); i++)
			if (/\d/.test(value[i])) count++
		return count
	}

	function caretPosForDigitCount(formatted, digitCount) {
		if (digitCount <= 0) return 0
		let c = 0
		for (let i = 0; i < formatted.length; i++) {
			if (/\d/.test(formatted[i])) {
				c++
				if (c === digitCount) return i + 1
			}
		}
		return formatted.length
	}

	// Получаем только цифры и гарантируем ведущую 7
	let digits = raw.replace(/\D+/g, '')
	if (digits.length > 0 && digits[0] !== '7') digits = '7' + digits

	const formatted = formatPhone(digits)
	el.value = formatted

	// Восстановление позиции курсора по количеству цифр
	const newPos = caretPosForDigitCount(formatted, digitCountBefore)
	el.selectionStart = el.selectionEnd = newPos

	validateField('phone')
	checkFormValidity()
})

// Регистрация обработчиков
fieldNames.forEach(name => {
	const el = fields[name]
	if (!el) return
	const onInput = () => {
		touched[name] = true
	}
	const onBlur = () => {
		touched[name] = true
		validateField(name)
		checkFormValidity()
	}

	if (el.tagName === 'SELECT' || el.type === 'checkbox') {
		el.addEventListener('change', () => {
			touched[name] = true
			validateField(name)
			checkFormValidity()
		})
	} else {
		el.addEventListener('input', onInput)
		el.addEventListener('blur', onBlur)
	}
})

// Submit
form.addEventListener('submit', function (e) {
	e.preventDefault()

	const keys = fieldNames
	const errorsFound = {}
	let valid = true
	keys.forEach(k => {
		const ok = validateField(k, { force: true })
		if (!ok) {
			valid = false
			const errEl = errors[k]
			errorsFound[k] = errEl ? errEl.textContent : 'Ошибка'
		}
	})

	if (!valid) {
		console.error('Form submission prevented, validation errors:', errorsFound)
		return
	}

	// Логи
	const data = {
		fullName: fields.fullName.value.trim(),
		phone: fields.phone.value.trim(),
		email: fields.email.value.trim(),
		comment: fields.comment.value.trim(),
		category: fields.category.value,
		consent: fields.consent.checked,
	}
	console.info('Form data:', data)

	// Сброс после отправки
	modal.style.display = 'block'
	modal.setAttribute('aria-hidden', 'false')
	form.reset()
	fieldNames.forEach(k => (touched[k] = false))
	submitBtn.disabled = true
})

// Модалка
function closeModal() {
	modal.style.display = 'none'
	modal.setAttribute('aria-hidden', 'true')
}
closeModalBtn.addEventListener('click', closeModal)

window.addEventListener('keydown', e => {
	if (e.key === 'Escape' && modal.style.display === 'block') closeModal()
})

modal.addEventListener('click', e => {
	if (e.target === modal) closeModal()
})

// Инициализация формы
checkFormValidity()
