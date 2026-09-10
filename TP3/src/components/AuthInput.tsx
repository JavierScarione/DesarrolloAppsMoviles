import {
    StyleSheet,
    TextInput,
    TextInputProps,
    View,
} from 'react-native'

interface AuthInputProps extends TextInputProps {
  error?: boolean
}

export default function AuthInput({
  error = false,
  style,
  ...props
}: AuthInputProps) {
  return (
    <View style={styles.container}>
      <TextInput
        {...props}
        style={[
          styles.input,
          error && styles.inputError,
          style,
        ]}
        placeholderTextColor="#A4A4A4"
        selectionColor="#4032C4"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#E1E1E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#292929',
  },

  inputError: {
    borderColor: '#FF5470',
  },
})