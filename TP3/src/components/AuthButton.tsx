import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
} from 'react-native'

interface AuthButtonProps {
  title: string
  onPress: () => void
  disabled?: boolean
  loading?: boolean
}

export default function AuthButton({
  title,
  onPress,
  disabled = false,
  loading = false,
}: AuthButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        (disabled || loading) && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.text}>{title}</Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    width: '100%',
    borderRadius: 12,
    backgroundColor: '#4032C4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabled: {
    opacity: 0.45,
  },

  pressed: {
    opacity: 0.8,
  },

  text: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
})