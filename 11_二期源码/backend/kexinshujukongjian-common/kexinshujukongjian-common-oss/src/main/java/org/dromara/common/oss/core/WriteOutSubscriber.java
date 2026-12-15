package org.dromara.common.oss.core;

import java.io.IOException;

/**
 * 写出订阅器
 *
 * @author 蚂蚁
 */
@FunctionalInterface
public interface WriteOutSubscriber<T> {

    void writeTo(T out) throws IOException;

}
