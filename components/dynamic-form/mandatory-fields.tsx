import React from 'react';

const MandatoryField = ({ parentFontSize = false }) => {
    return <span className={`${parentFontSize ? '' : 'text-[18px]'} text-red-500 style={{ lineHeight: 1 }}`}>*</span>;
};

export default MandatoryField;
