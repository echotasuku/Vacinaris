import React from 'react';
import Select, { components as SelectComponents } from 'react-select';
import { FiFilter } from 'react-icons/fi';

// Estilos exclusivos dos filtros das listagens. Não afetam selects de formulários.
const azul = '#0d6efd';
const styles = {
    container: (base) => ({ ...base, width: '100%', minWidth: 0 }),
    control: (base, state) => ({
        ...base,
        minHeight: 42,
        height: 'auto',
        maxHeight: 'none',
        borderRadius: 8,
        borderColor: state.isFocused ? '#86b7fe' : '#ced4da',
        boxShadow: state.isFocused ? '0 0 0 3px rgba(13, 110, 253, .15)' : 'none',
        backgroundColor: '#fff',
        alignItems: 'center',
        flexWrap: 'nowrap',
        cursor: 'pointer',
        '&:hover': { borderColor: '#86b7fe' }
    }),
    valueContainer: (base) => ({
        ...base,
        minWidth: 0,
        minHeight: 40,
        height: 'auto',
        maxHeight: 'none',
        padding: '5px 8px',
        // O React Select usa grid quando o campo está vazio, evitando que o
        // placeholder e o input disputem espaço. Com chips, usa flex.
        flex: '1 1 0%',
        display: base.display,
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 4,
        overflow: 'visible'
    }),
    input: (base) => ({
        ...base,
        color: '#212529',
        minWidth: 32,
        margin: 0,
        padding: '2px 0',
        lineHeight: '1.4',
        fontSize: '0.875rem'
    }),
    placeholder: (base) => ({
        ...base,
        color: '#6c757d',
        fontSize: '0.875rem',
        lineHeight: '1.4',
        maxWidth: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        margin: 0
    }),
    multiValue: (base) => ({
        ...base,
        backgroundColor: '#e7f1ff',
        border: '1px solid #b6d4fe',
        borderRadius: 14,
        color: '#0a53be',
        fontSize: '0.8125rem',
        fontWeight: 600,
        minWidth: 0,
        maxWidth: '100%',
        margin: 0,
        padding: '2px 5px 2px 8px',
        display: 'inline-flex',
        alignItems: 'center'
    }),
    multiValueLabel: (base) => ({
        ...base,
        color: '#0a53be',
        fontSize: '0.8125rem',
        fontWeight: 600,
        lineHeight: '1.4',
        padding: 0,
        whiteSpace: 'normal',
        minWidth: 0,
        overflow: 'visible',
        overflowWrap: 'anywhere'
    }),
    multiValueRemove: (base) => ({
        ...base,
        color: '#0a53be',
        borderRadius: '50%',
        padding: 3,
        marginLeft: 3,
        flexShrink: 0,
        cursor: 'pointer',
        ':hover': { backgroundColor: '#b6d4fe', color: '#084298' }
    }),
    indicatorsContainer: (base) => ({ ...base, flexShrink: 0, alignSelf: 'center' }),
    dropdownIndicator: (base) => ({ ...base, color: '#6c757d', padding: 7, ':hover': { color: azul } }),
    clearIndicator: (base) => ({ ...base, color: '#6c757d', padding: 7, ':hover': { color: azul } }),
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({ ...base, borderRadius: 8, overflow: 'hidden', marginTop: 4, boxShadow: '0 4px 14px rgba(0,0,0,.14)' }),
    menuList: (base) => ({ ...base, padding: 4 }),
    groupHeading: (base) => ({ ...base, color: '#6c757d', fontWeight: 700, fontSize: '0.75rem' }),
    option: (base, state) => ({
        ...base,
        borderRadius: 5,
        margin: 0,
        padding: '9px 10px',
        fontSize: '0.875rem',
        lineHeight: '1.4',
        fontWeight: state.isSelected ? 600 : 400,
        cursor: state.isDisabled ? 'not-allowed' : 'pointer',
        color: state.isSelected ? '#fff' : state.isDisabled ? '#adb5bd' : '#212529',
        backgroundColor: state.isSelected ? azul : state.isFocused ? '#e7f1ff' : '#fff',
        ':active': { backgroundColor: state.isSelected ? '#0b5ed7' : '#cfe2ff' }
    })
};

const Control = (props) => (
    <SelectComponents.Control {...props}>
        <span className="vac-select-icone" aria-hidden="true"><FiFilter size={16} /></span>
        {props.children}
    </SelectComponents.Control>
);

// Os componentes customizados de cada página continuam válidos (inclusive seus ícones).
export default function FiltroSelect({ components, className, ...props }) {
    return (
        <Select
            hideSelectedOptions={false}
            {...props}
            className={['vac-filtro-select', className].filter(Boolean).join(' ')}
            classNamePrefix="vacinaris-filtro"
            styles={styles}
            components={{ Control, ...components }}
            aria-label={props['aria-label'] || props.placeholder || 'Filtrar registros'}
        />
    );
}
