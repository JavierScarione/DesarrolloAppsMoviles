import {
    StyleSheet,
    Text,
    View,
} from 'react-native'

interface PasswordChecklistProps {
  password: string
}

function Requirement({
  valid,
  text,
}: {
  valid: boolean
  text: string
}) {
  return (
    <View style={styles.requirement}>
      <View
        style={[
          styles.circle,
          valid && styles.circleValid,
        ]}
      >
        <Text
          style={[
            styles.check,
            valid && styles.checkValid,
          ]}
        >
          {valid ? '✓' : ''}
        </Text>
      </View>

      <Text
        style={[
          styles.requirementText,
          valid && styles.requirementTextValid,
        ]}
      >
        {text}
      </Text>
    </View>
  )
}

export default function PasswordChecklist({
  password,
}: PasswordChecklistProps) {
  const minLength = password.length >= 8
  const uppercase = /[A-Z]/.test(password)
  const lowercase = /[a-z]/.test(password)
  const number = /[0-9]/.test(password)
  const symbol = /[^A-Za-z0-9]/.test(password)

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        La contraseña debe contener:
      </Text>

      <Requirement
        valid={minLength}
        text="Al menos 8 caracteres"
      />

      <Requirement
        valid={uppercase}
        text="Una letra mayúscula"
      />

      <Requirement
        valid={lowercase}
        text="Una letra minúscula"
      />

      <Requirement
        valid={number}
        text="Un número"
      />

      <Requirement
        valid={symbol}
        text="Un símbolo"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 10,
    marginBottom: 8,
  },

  title: {
    fontSize: 12,
    color: '#777777',
    marginBottom: 8,
  },

  requirement: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },

  circle: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 7,
  },

  circleValid: {
    backgroundColor: '#4032C4',
    borderColor: '#4032C4',
  },

  check: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },

  checkValid: {
    color: '#FFFFFF',
  },

  requirementText: {
    color: '#888888',
    fontSize: 12,
  },

  requirementTextValid: {
    color: '#4032C4',
  },
})