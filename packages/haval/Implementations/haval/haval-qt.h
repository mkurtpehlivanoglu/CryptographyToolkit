
#pragma once

#include "haval.h"

#include <QtGlobal>

QT_BEGIN_NAMESPACE

class QByteArray;
class QIODevice;

#if QT_VERSION >= QT_VERSION_CHECK(6, 0, 0)
class QByteArrayView;
#endif

QT_END_NAMESPACE

namespace haval
{

template<unsigned int pass_cnt, unsigned int fpt_len>
class QHaval
{
public:
    using impl_type = haval<pass_cnt, fpt_len>;

#if QT_VERSION >= QT_VERSION_CHECK(6, 0, 0)
    using size_type = QT_PREPEND_NAMESPACE(qsizetype);
#else
    using size_type = int;
#endif

    static constexpr size_type result_size = static_cast<int>(fpt_len) >> 3;

public:
    // initialization
    void start();
    // updating routine
    void update(const void* data, size_type data_len);
    // finalization
    void endTo(void* data);
    QT_PREPEND_NAMESPACE(QByteArray) end();

    // hash a block
    static QT_PREPEND_NAMESPACE(QByteArray) hash(const void* data, size_type data_len);
    // hash a byte array
    static QT_PREPEND_NAMESPACE(QByteArray) hash(const QT_PREPEND_NAMESPACE(QByteArray)& data);
    // hash a stream
    static QT_PREPEND_NAMESPACE(QByteArray) hash(QT_PREPEND_NAMESPACE(QIODevice)* device);

#if QT_VERSION >= QT_VERSION_CHECK(6, 0, 0)
    // hash a byte array view
    static QT_PREPEND_NAMESPACE(QByteArray) hash(const QT_PREPEND_NAMESPACE(QByteArrayView)& data);
#endif

private:
    impl_type m_impl;
};

} 